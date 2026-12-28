// moonii reminder service (beta v1) — Supabase Edge Function.
//
// Runs every 15 minutes (see README in this folder). For each tester who has
// turned notifications on, it works out her local time and phase, and sends
// any reminder that is due in this 15-minute window and has not been sent
// today. Settings come from user_onboarding.responses.betaExtras.notifications
// (written by the app's Notification settings screen).
//
// Secrets to set (Supabase → Edge Functions → Secrets):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (e.g. mailto:hello@…),
//   CRON_SECRET (any long random string; the cron job sends it).
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.

import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import tips from "./tips.json" with { type: "json" };

type Phase = "menstrual" | "follicular" | "ovulatory" | "luteal";
type Pillar = "Mind" | "Movement" | "Nourishment";
type Tip = { id: string; pillar: Pillar; phase: Phase; nudge: string };
type Prefs = {
  enabled: boolean;
  logReminder: { enabled: boolean; time: string };
  helpedTips: { enabled: boolean };
  phaseHeadsUp: { enabled: boolean; daysBefore: number };
  pillars: Record<Pillar, { enabled: boolean; frequency: "daily" | "every2" | "weekly"; time: string }>;
  mutedUntil: string | null;
  timezone: string;
};

const WINDOW_MIN = 15;
const HELPED_TIME = "09:00";   // helped-tip reminder: first day of the phase
const HEADSUP_TIME = "18:00";  // phase heads-up
const WEEKLY_DAY = 1;          // weekly pillar reminders go out on Mondays
const PHASE_NAME: Record<Phase, string> = { menstrual: "menstrual", follicular: "follicular", ovulatory: "ovulatory", luteal: "luteal" };
// Second line of the heads-up, per phase. Only the follicular line has been
// written by Mandeep so far; the others send the first sentence alone.
const HEADSUP_EXTRA: Partial<Record<Phase, string>> = {
  follicular: "This is a good time to book that class for next week.",
};

// ---- cycle maths (same rules as lib/cycleCalendar.ts in the app) ----
const DAY = 86400000;
const civil = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / DAY;
function phaseForDay(day: number, length: number, period: number): Phase {
  if (day <= period) return "menstrual";
  const ov = Math.floor(length / 2);
  if (day < ov) return "follicular";
  if (day < Math.min(length + 1, ov + 3)) return "ovulatory";
  return "luteal";
}
function cycleDay(dateIso: string, anchor: string, length: number) {
  return (((civil(dateIso) - civil(anchor)) % length) + length) % length + 1;
}

function localNow(tz: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23" })
      .formatToParts(new Date()).map((p) => [p.type, p.value]),
  );
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.weekday);
  return { date: `${parts.year}-${parts.month}-${parts.day}`, minutes: +parts.hour * 60 + +parts.minute, weekday };
}
const toMin = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3, 5);
const due = (time: string, nowMin: number) => nowMin >= toMin(time) && nowMin < toMin(time) + WINDOW_MIN;
const addDays = (iso: string, n: number) => new Date((civil(iso) + n) * DAY).toISOString().slice(0, 10);

Deno.serve(async (req) => {
  if (req.headers.get("authorization") !== `Bearer ${Deno.env.get("CRON_SECRET")}`) return new Response("forbidden", { status: 403 });
  webpush.setVapidDetails(Deno.env.get("VAPID_SUBJECT")!, Deno.env.get("VAPID_PUBLIC_KEY")!, Deno.env.get("VAPID_PRIVATE_KEY")!);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

  const { data: subs, error } = await db.from("push_subscriptions").select("id,user_id,endpoint,p256dh,auth");
  if (error) return new Response(error.message, { status: 500 });
  const byUser = new Map<string, typeof subs>();
  for (const s of subs ?? []) byUser.set(s.user_id, [...(byUser.get(s.user_id) ?? []), s]);
  if (!byUser.size) return Response.json({ sent: 0 });

  const { data: rows } = await db.from("user_onboarding").select("user_id,responses").in("user_id", [...byUser.keys()]);
  let sent = 0;

  for (const row of rows ?? []) {
    const r = row.responses ?? {};
    const prefs: Prefs | undefined = r.betaExtras?.notifications;
    const cs = r.cycleSettings ?? {};
    if (!prefs?.enabled) continue;
    if (prefs.mutedUntil && prefs.mutedUntil > new Date().toISOString()) continue;
    const now = localNow(prefs.timezone || "UTC");
    const anchor: string | null = cs.lastPeriodStart ?? null;
    const length = Number(cs.cycleLength) || 28;
    const period = Number(cs.periodLength) || 5;
    const day = anchor ? cycleDay(now.date, anchor, length) : null;
    const phase = day ? phaseForDay(day, length, period) : null;

    const messages: { kind: string; body: string }[] = [];

    // 1. Log reminder: only if today has not been logged.
    const todayLog = r.dailyLogs?.[now.date];
    if (prefs.logReminder?.enabled && due(prefs.logReminder.time, now.minutes) && (!todayLog || todayLog.deleted)) {
      messages.push({ kind: "log", body: "How did today feel? Take a minute to log it in moonii." });
    }

    // 2. Phase heads-up, N days before the next phase starts.
    if (anchor && prefs.phaseHeadsUp?.enabled && due(HEADSUP_TIME, now.minutes)) {
      const n = prefs.phaseHeadsUp.daysBefore || 3;
      const later = addDays(now.date, n);
      const thenPhase = phaseForDay(cycleDay(later, anchor, length), length, period);
      const dayBefore = phaseForDay(cycleDay(addDays(later, -1), anchor, length), length, period);
      if (thenPhase !== dayBefore) {
        const extra = HEADSUP_EXTRA[thenPhase];
        messages.push({ kind: "headsup", body: `In ${n} days your ${PHASE_NAME[thenPhase]} phase starts.${extra ? ` ${extra}` : ""}` });
      }
    }

    // 3. Helped tips (from month 2): first day of a phase she has answered before.
    if (anchor && phase && prefs.helpedTips?.enabled && due(HELPED_TIME, now.minutes)) {
      const firstDay = phaseForDay(cycleDay(addDays(now.date, -1), anchor, length), length, period) !== phase;
      const cycleStart = addDays(now.date, -(day! - 1));
      const earlier = Object.values(r.betaExtras?.checkins ?? {}) as { phase: Phase; cycleStart: string; helped: string[] }[];
      const helpedIds = earlier.filter((c) => c.phase === phase && c.cycleStart < cycleStart).flatMap((c) => c.helped ?? []);
      if (firstDay && helpedIds.length) {
        const tip = (tips as Tip[]).find((t) => t.id === helpedIds[helpedIds.length - 1]);
        if (tip) messages.push({ kind: "helped", body: `Last ${PHASE_NAME[phase]} phase, this helped you: ${tip.nudge}` });
      }
    }

    // 4. Pillar ideas.
    if (phase) {
      for (const pillar of ["Mind", "Movement", "Nourishment"] as Pillar[]) {
        const p = prefs.pillars?.[pillar];
        if (!p?.enabled || !due(p.time, now.minutes)) continue;
        if (p.frequency === "every2" && civil(now.date) % 2 !== 0) continue;
        if (p.frequency === "weekly" && now.weekday !== WEEKLY_DAY) continue;
        const pool = (tips as Tip[]).filter((t) => t.pillar === pillar && t.phase === phase);
        if (!pool.length) continue;
        const tip = pool[civil(now.date) % pool.length];
        messages.push({ kind: pillar.toLowerCase(), body: `${pillar}: ${tip.nudge}` });
      }
    }

    for (const m of messages) {
      // Claim the slot first so a retry never sends the same reminder twice.
      const { error: dup } = await db.from("notification_log").insert({ user_id: row.user_id, kind: m.kind, local_date: now.date });
      if (dup) continue;
      for (const s of byUser.get(row.user_id) ?? []) {
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title: "moonii", body: m.body, tag: m.kind, url: "/" }));
          await db.from("push_subscriptions").update({ last_sent_at: new Date().toISOString() }).eq("id", s.id);
          sent++;
        } catch (e) {
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) { // phone unsubscribed: forget it
            await db.from("push_subscriptions").delete().eq("id", s.id);
            byUser.set(row.user_id, (byUser.get(row.user_id) ?? []).filter((x) => x.id !== s.id));
          }
        }
      }
    }
  }
  return Response.json({ sent });
});
