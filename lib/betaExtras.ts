// Beta v1 data that lives beside settings and daily logs (no React, no
// storage, no network, so the rules can be unit-tested).
//
// Stored per account on the device (moonii:extras:<userId>) and in Supabase
// inside user_onboarding.responses.betaExtras, so it follows the account.
//
// - tipsShown:   the tip shown on Home for each pillar, per calendar day.
//                Used to know which tips she was given in a phase.
// - checkins:    end-of-phase check-in answers, keyed "<cycleStart>:<phase>".
//                helped = tip ids she marked Helped; none = she tapped
//                "None this time". No record = she has not answered.
// - periodStarts: every period start she has recorded (YYYY-MM-DD). Cycle
//                reports are built from consecutive starts.
// - consent:     sign-up consent records (date, time, document version).
// - notifications: notification settings (all off by default).

import type { Pillar } from "@/data/tipLibrary";

export type PhaseName = "menstrual" | "follicular" | "ovulatory" | "luteal";
export const PILLARS: Pillar[] = ["Movement", "Mind", "Nourishment"];

export interface CheckinRecord {
  phase: PhaseName;
  cycleStart: string;
  /** The tips shown in the card, one per pillar. */
  tipIds: Partial<Record<Pillar, string>>;
  helped: string[];
  none: boolean;
  answeredAt: string;
}

export interface ConsentRecord {
  version: string;
  acceptedAt: string;
  over18: true;
  healthData: true;
  policyAndAgreement: true;
}

export type ReminderTime = "morning" | "evening" | "custom";

export interface PillarReminder {
  enabled: boolean;
  /** "daily" | "every2" | "weekly" */
  frequency: "daily" | "every2" | "weekly";
  time: string; // HH:MM
}

export interface NotificationPrefs {
  /** Master switch. Off until she turns it on and the browser allows it. */
  enabled: boolean;
  logReminder: { enabled: boolean; time: string };
  helpedTips: { enabled: boolean };
  phaseHeadsUp: { enabled: boolean; daysBefore: number };
  pillars: Record<Pillar, PillarReminder>;
  /** ISO date-time; while in the future nothing is sent. */
  mutedUntil: string | null;
  timezone: string;
  updatedAt: string;
}

export interface BetaExtras {
  tipsShown: Record<string, Partial<Record<Pillar, string>>>;
  checkins: Record<string, CheckinRecord>;
  periodStarts: string[];
  consent: ConsentRecord[];
  notifications: NotificationPrefs | null;
}

export const EMPTY_EXTRAS: BetaExtras = {
  tipsShown: {},
  checkins: {},
  periodStarts: [],
  consent: [],
  notifications: null,
};

export function defaultNotificationPrefs(timezone = "UTC"): NotificationPrefs {
  return {
    enabled: false,
    logReminder: { enabled: true, time: "19:00" },
    helpedTips: { enabled: true },
    phaseHeadsUp: { enabled: true, daysBefore: 3 },
    pillars: {
      Mind: { enabled: false, frequency: "daily", time: "08:00" },
      Movement: { enabled: false, frequency: "daily", time: "08:00" },
      Nourishment: { enabled: false, frequency: "daily", time: "12:00" },
    },
    mutedUntil: null,
    timezone,
    updatedAt: new Date(0).toISOString(),
  };
}

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
const PHASES: PhaseName[] = ["menstrual", "follicular", "ovulatory", "luteal"];

function isObj(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

/** Accept only well-formed data; drop anything else. */
export function sanitizeExtras(raw: unknown): BetaExtras {
  if (!isObj(raw)) return { ...EMPTY_EXTRAS, tipsShown: {}, checkins: {}, periodStarts: [], consent: [] };
  const tipsShown: BetaExtras["tipsShown"] = {};
  if (isObj(raw.tipsShown)) {
    for (const [date, picks] of Object.entries(raw.tipsShown)) {
      if (!DATE_KEY.test(date) || !isObj(picks)) continue;
      const clean: Partial<Record<Pillar, string>> = {};
      for (const p of PILLARS) if (typeof picks[p] === "string") clean[p] = picks[p] as string;
      tipsShown[date] = clean;
    }
  }
  const checkins: BetaExtras["checkins"] = {};
  if (isObj(raw.checkins)) {
    for (const [key, rec] of Object.entries(raw.checkins)) {
      if (!isObj(rec) || !PHASES.includes(rec.phase as PhaseName) || typeof rec.cycleStart !== "string") continue;
      checkins[key] = {
        phase: rec.phase as PhaseName,
        cycleStart: rec.cycleStart,
        tipIds: isObj(rec.tipIds) ? (rec.tipIds as CheckinRecord["tipIds"]) : {},
        helped: Array.isArray(rec.helped) ? rec.helped.filter((x): x is string => typeof x === "string") : [],
        none: rec.none === true,
        answeredAt: typeof rec.answeredAt === "string" ? rec.answeredAt : new Date(0).toISOString(),
      };
    }
  }
  const periodStarts = Array.isArray(raw.periodStarts)
    ? [...new Set(raw.periodStarts.filter((d): d is string => typeof d === "string" && DATE_KEY.test(d)))].sort()
    : [];
  const consent = Array.isArray(raw.consent)
    ? raw.consent.filter((c): c is ConsentRecord => isObj(c) && typeof c.version === "string" && typeof c.acceptedAt === "string")
    : [];
  const notifications = isObj(raw.notifications) ? (raw.notifications as unknown as NotificationPrefs) : null;
  return { tipsShown, checkins, periodStarts, consent, notifications };
}

/** Merge two copies (device + server). Never loses an answer or a record. */
export function mergeExtras(a: BetaExtras, b: BetaExtras): BetaExtras {
  const tipsShown = { ...b.tipsShown, ...a.tipsShown };
  const checkins: BetaExtras["checkins"] = { ...b.checkins };
  for (const [key, rec] of Object.entries(a.checkins)) {
    const other = checkins[key];
    if (!other || rec.answeredAt >= other.answeredAt) checkins[key] = rec;
  }
  const periodStarts = [...new Set([...a.periodStarts, ...b.periodStarts])].sort();
  const seen = new Set<string>();
  const consent = [...b.consent, ...a.consent]
    .sort((x, y) => x.acceptedAt.localeCompare(y.acceptedAt))
    .filter((c) => (seen.has(c.version) ? false : (seen.add(c.version), true)));
  let notifications = a.notifications ?? b.notifications;
  if (a.notifications && b.notifications) {
    notifications = a.notifications.updatedAt >= b.notifications.updatedAt ? a.notifications : b.notifications;
  }
  return { tipsShown, checkins, periodStarts, consent, notifications };
}

export function checkinKey(cycleStart: string, phase: PhaseName): string {
  return `${cycleStart}:${phase}`;
}

/** The most-shown tip per pillar across the given days (ties: the latest). */
export function tipsForDays(tipsShown: BetaExtras["tipsShown"], days: string[]): Partial<Record<Pillar, string>> {
  const result: Partial<Record<Pillar, string>> = {};
  for (const pillar of PILLARS) {
    const counts = new Map<string, { n: number; last: string }>();
    for (const day of days) {
      const id = tipsShown[day]?.[pillar];
      if (!id) continue;
      const prev = counts.get(id);
      counts.set(id, { n: (prev?.n ?? 0) + 1, last: day > (prev?.last ?? "") ? day : prev!.last });
    }
    let best: [string, { n: number; last: string }] | null = null;
    for (const entry of counts) {
      if (!best || entry[1].n > best[1].n || (entry[1].n === best[1].n && entry[1].last > best[1].last)) best = entry;
    }
    if (best) result[pillar] = best[0];
  }
  return result;
}
