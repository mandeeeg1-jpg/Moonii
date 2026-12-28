// Phase instances, end-of-phase check-ins and full-cycle reports (beta v1).
// Pure functions: no React, no storage.
//
// Cycle dates follow the app's existing estimate: the current cycle starts on
// the recorded period start (repeating every cycleLength days if no new
// period has been recorded), and phases use the same day ranges as Home.

import { civilDay, cycleStartForDate, isoForCivilDay, phaseForCycleDay, phaseRange } from "@/lib/cycleCalendar";
import { checkinKey, tipsForDays, type BetaExtras, type CheckinRecord, type PhaseName } from "@/lib/betaExtras";
import type { Pillar } from "@/data/tipLibrary";

export const PHASE_ORDER: PhaseName[] = ["menstrual", "follicular", "ovulatory", "luteal"];

export interface CycleBasics {
  lastPeriodStart: string | null;
  cycleLength: number;
  periodLength: number;
}

export interface PhaseInstance {
  phase: PhaseName;
  cycleStart: string; // YYYY-MM-DD
  firstDay: string;
  lastDay: string;
  key: string;
}

function days(from: number, to: number): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d++) out.push(isoForCivilDay(d));
  return out;
}

/** All recorded period starts, including the current anchor, oldest first. */
export function recordedStarts(extras: BetaExtras, basics: CycleBasics): string[] {
  const all = new Set(extras.periodStarts);
  if (basics.lastPeriodStart) all.add(basics.lastPeriodStart);
  return [...all].sort();
}

function instanceFor(phase: PhaseName, startDay: number, cycleEndDay: number, basics: CycleBasics): PhaseInstance | null {
  const range = phaseRange(phase, basics.cycleLength, basics.periodLength);
  if (!range) return null;
  const first = startDay + range[0] - 1;
  const last = Math.min(startDay + range[1] - 1, cycleEndDay);
  if (first > last) return null;
  const cycleStart = isoForCivilDay(startDay);
  return { phase, cycleStart, firstDay: isoForCivilDay(first), lastDay: isoForCivilDay(last), key: checkinKey(cycleStart, phase) };
}

/** The phase she is in today, and the one that ended most recently. */
export function currentAndPreviousInstances(today: string, extras: BetaExtras, basics: CycleBasics) {
  const startDay = cycleStartForDate(today, basics.lastPeriodStart, basics.cycleLength);
  const todayDay = civilDay(today);
  if (startDay === null || todayDay === null) return { current: null, previous: null };
  const cycleEnd = startDay + basics.cycleLength - 1;
  const phases = PHASE_ORDER.map((p) => instanceFor(p, startDay, cycleEnd, basics)).filter((x): x is PhaseInstance => !!x);
  const idx = phases.findIndex((p) => p.firstDay <= today && today <= p.lastDay);
  const current = idx >= 0 ? phases[idx] : null;
  let previous: PhaseInstance | null = idx > 0 ? phases[idx - 1] : null;
  if (idx === 0) {
    // Previous cycle's last phase. Use the recorded start before this one if
    // there is one (her real cycle length), otherwise the estimate.
    const starts = recordedStarts(extras, basics).map(civilDay).filter((d): d is number => d !== null && d < startDay);
    const prevStart = starts.length ? starts[starts.length - 1] : startDay - basics.cycleLength;
    const prevPhases = PHASE_ORDER.map((p) => instanceFor(p, prevStart, startDay - 1, basics)).filter((x): x is PhaseInstance => !!x);
    previous = prevPhases[prevPhases.length - 1] ?? null;
  }
  return { current, previous };
}

export interface DueCheckin {
  instance: PhaseInstance;
  tipIds: Partial<Record<Pillar, string>>;
}

/**
 * The check-in to show on Home, or null.
 * - On the last day of a phase: that phase.
 * - Otherwise: the phase that ended most recently, if not answered yet.
 * Once answered it does not come back until the next phase ends.
 * Only phases in which Home showed her tips get a check-in.
 */
export function dueCheckin(today: string, extras: BetaExtras, basics: CycleBasics): DueCheckin | null {
  const { current, previous } = currentAndPreviousInstances(today, extras, basics);
  const candidate = current && current.lastDay === today ? current : previous;
  if (!candidate || extras.checkins[candidate.key]) return null;
  const from = civilDay(candidate.firstDay)!, to = civilDay(candidate.lastDay)!;
  const tipIds = tipsForDays(extras.tipsShown, days(from, to));
  if (!Object.keys(tipIds).length) return null;
  return { instance: candidate, tipIds };
}

// ─── Cycle reports ──────────────────────────────────────────────────────────

export interface CycleReport {
  start: string;
  end: string; // day before the next period
  length: number;
  phases: { phase: PhaseName; days: number; first: string; last: string }[];
  moods: { mood: string; days: number; phase: PhaseName }[];
  symptoms: { symptom: string; dates: string[] }[];
  helped: { pillar: Pillar; tipId: string; phase: PhaseName }[];
  anyCheckinAnswered: boolean;
  loggedDays: number;
}

type LogLike = { moods?: string[]; symptoms?: string[] };

/**
 * One report per completed cycle (first day of one period to the day before
 * the next). A report arrives when the next period starts, after the luteal
 * check-in: it is listed once that check-in is answered, or once the next
 * period phase has ended if she never answered it.
 */
export function cycleReports(today: string, extras: BetaExtras, basics: CycleBasics, logs: Record<string, LogLike>, pillarOf: (tipId: string) => Pillar | undefined): CycleReport[] {
  const starts = recordedStarts(extras, basics);
  const reports: CycleReport[] = [];
  for (let i = 0; i < starts.length - 1; i++) {
    const s = civilDay(starts[i])!, next = civilDay(starts[i + 1])!;
    const end = next - 1, length = next - s;
    if (length < 10) continue; // two starts recorded days apart: not a cycle
    const lutealKey = Object.keys(extras.checkins).find((k) => {
      const rec = extras.checkins[k];
      const cs = civilDay(rec.cycleStart);
      return rec.phase === "luteal" && cs !== null && cs >= s && cs <= end;
    });
    const periodPhaseOver = (civilDay(today) ?? 0) > next + basics.periodLength - 1;
    if (!lutealKey && !periodPhaseOver) continue;

    const phaseOfDate = (d: number): PhaseName => phaseForCycleDay(d - s + 1, length, basics.periodLength);
    const phases = PHASE_ORDER.map((phase) => {
      const ds = days(s, end).filter((iso) => phaseOfDate(civilDay(iso)!) === phase);
      return { phase, days: ds.length, first: ds[0] ?? "", last: ds[ds.length - 1] ?? "" };
    }).filter((p) => p.days > 0);

    const moodPhase = new Map<string, Map<PhaseName, number>>();
    const symptomDates = new Map<string, string[]>();
    let loggedDays = 0;
    for (const iso of days(s, end)) {
      const log = logs[iso];
      if (!log) continue;
      loggedDays++;
      const ph = phaseOfDate(civilDay(iso)!);
      for (const m of log.moods ?? []) {
        const byPhase = moodPhase.get(m) ?? new Map<PhaseName, number>();
        byPhase.set(ph, (byPhase.get(ph) ?? 0) + 1);
        moodPhase.set(m, byPhase);
      }
      for (const sym of log.symptoms ?? []) {
        if (sym === "None") continue;
        symptomDates.set(sym, [...(symptomDates.get(sym) ?? []), iso]);
      }
    }
    const moods = [...moodPhase.entries()].map(([mood, byPhase]) => {
      let total = 0, best: PhaseName = "menstrual", bestN = -1;
      for (const p of PHASE_ORDER) { const n = byPhase.get(p) ?? 0; total += n; if (n > bestN) { best = p; bestN = n; } }
      return { mood, days: total, phase: best };
    }).sort((a, b) => b.days - a.days);
    const symptoms = [...symptomDates.entries()].map(([symptom, dates]) => ({ symptom, dates })).sort((a, b) => b.dates.length - a.dates.length);

    const checkins = Object.values(extras.checkins).filter((rec: CheckinRecord) => {
      const cs = civilDay(rec.cycleStart);
      return cs !== null && cs >= s && cs <= end;
    });
    const helped = checkins.flatMap((rec) => rec.helped.map((tipId) => ({ tipId, phase: rec.phase, pillar: pillarOf(tipId) }))).filter((h): h is { tipId: string; phase: PhaseName; pillar: Pillar } => !!h.pillar);
    reports.push({ start: starts[i], end: isoForCivilDay(end), length, phases, moods, symptoms, helped, anyCheckinAnswered: checkins.length > 0, loggedDays });
  }
  return reports.reverse(); // newest first
}
