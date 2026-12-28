import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import Svg, { Circle } from "react-native-svg";
import PillarIcon from "@/components/PillarIcon";
import { PHASE_THEME, BASE_THEME, BRAND } from "@/lib/phaseTheme";
import { civilDay, formatCivilDay, moodLabel } from "@/lib/cycleCalendar";
import { translate, translateOption, isRTL } from "@/lib/i18n";
import { beta } from "@/lib/betaLabels";
import { TIP_LIBRARY, type Pillar } from "@/data/tipLibrary";
import { getLocalizedTip, useTipLocale } from "@/lib/tipLocales";
import { FONT_BODY, FONT_BOLD, FONT_HEADING, FONT_MEDIUM } from "@/lib/fonts";
import type { CycleReport } from "@/lib/cycleHistory";
import type { PhaseName } from "@/lib/betaExtras";

const PILLAR_KEYS: Record<Pillar, string> = { Nourishment: "nourishment", Movement: "movement", Mind: "mind" };
const ORDER: PhaseName[] = ["menstrual", "follicular", "ovulatory", "luteal"];

/** Each report gets its own colours: the cover takes one phase colour (by the
 * month the cycle started), the three circles take the other three. */
export function coverColours(report: CycleReport) {
  const month = Number(report.start.slice(5, 7)) - 1;
  const main = ORDER[month % 4];
  const others = ORDER.filter((p) => p !== main);
  return { background: PHASE_THEME[main].accent, circles: others.map((p) => PHASE_THEME[p].soft) };
}

function fmt(iso: string, language: string, opts: Intl.DateTimeFormatOptions) {
  const d = civilDay(iso);
  return d === null ? iso : formatCivilDay(d, language, opts);
}

/** The month most of the cycle fell in, e.g. "March". */
function mainMonth(report: CycleReport, language: string): string {
  const s = civilDay(report.start)!, e = civilDay(report.end)!;
  const counts = new Map<string, number>();
  for (let d = s; d <= e; d++) { const m = formatCivilDay(d, language, { month: "long" }); counts.set(m, (counts.get(m) ?? 0) + 1); }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

export function dateRange(report: CycleReport, language: string) {
  return `${fmt(report.start, language, { day: "numeric", month: "short" })} – ${fmt(report.end, language, { day: "numeric", month: "short", year: "numeric" })}`;
}

export function Circles({ size, fills, stroke = BASE_THEME.dark }: { size: number; fills: string[]; stroke?: string }) {
  // Same three-circle mark as the app header (BrandLockup), filled.
  const r = size * 0.27, sw = Math.max(2, size * 0.035);
  return (
    <View pointerEvents="none"><Svg width={size} height={size * 0.92} viewBox={`0 0 ${size} ${size * 0.92}`}>
      <Circle cx={size * 0.5} cy={size * 0.3} r={r} fill={fills[0]} stroke={stroke} strokeWidth={sw} />
      <Circle cx={size * 0.3} cy={size * 0.62} r={r} fill={fills[1]} stroke={stroke} strokeWidth={sw} />
      <Circle cx={size * 0.7} cy={size * 0.62} r={r} fill={fills[2]} stroke={stroke} strokeWidth={sw} />
      <Circle cx={size * 0.5} cy={size * 0.3} r={r} fill="none" stroke={stroke} strokeWidth={sw} />
    </Svg></View>
  );
}

export default function CycleReportView({ report, previous, language, onClose, onAllReports }: {
  report: CycleReport;
  previous?: CycleReport;
  language: string;
  onClose: () => void;
  onAllReports: () => void;
}) {
  useTipLocale(language);
  const rtl = isRTL(language);
  const colours = coverColours(report);
  const month = mainMonth(report, language);
  const maxMood = Math.max(1, ...report.moods.map((m) => m.days));
  const diff = previous ? report.length - previous.length : null;
  const dayLabel = (n: number) => `${n.toLocaleString(language)} ${n === 1 ? beta(language, "dayWord") : beta(language, "daysWord")}`;
  const startDay = civilDay(report.start)!;
  const ta = rtl ? styles.rtl : null;

  return (
    <View testID="cycle-report">
      {/* Cover */}
      <View style={[styles.section, { backgroundColor: colours.background, paddingTop: 28 }]}>
        <View style={[styles.coverTop, rtl && styles.rowRtl]}>
          <Text style={styles.coverDates}>{dateRange(report, language)}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={beta(language, "close")} onPress={onClose} testID="report-close"><Feather name="x" size={22} color={BASE_THEME.dark} /></Pressable>
        </View>
        <Text style={[styles.wordmark, ta]}>moonii</Text>
        <View style={{ alignItems: "center", marginVertical: 10 }}><Circles size={300} fills={colours.circles} /></View>
        <Text style={[styles.coverTitle, ta]}>{beta(language, "reportCoverTitle", { month })}</Text>
        <Text style={[styles.coverBody, ta]}>{beta(language, "reportCoverBody", { days: report.length.toLocaleString(language) })}</Text>
      </View>

      {/* Your cycle ran for */}
      <View style={[styles.section, { backgroundColor: BASE_THEME.bg }]}>
        <Text style={[styles.h2, ta]}>{beta(language, "reportRanFor")}</Text>
        <View style={[styles.bigRow, rtl && styles.rowRtl]}>
          <Text testID="report-length" style={styles.bigNumber}>{report.length.toLocaleString(language)}</Text>
          <Text style={styles.bigUnit}>{beta(language, "daysWord")}</Text>
        </View>
        {diff !== null && diff !== 0 ? (
          <Text style={[styles.body, ta]}>{beta(language, diff > 0 ? "reportLonger" : "reportShorter", { days: dayLabel(Math.abs(diff)) })}</Text>
        ) : null}
      </View>
      {report.phases.map((p) => (
        <View key={p.phase} testID={`report-phase-${p.phase}`} style={[styles.phaseBlock, { backgroundColor: PHASE_THEME[p.phase].accent, minHeight: 64 + p.days * 14 }]}>
          <View style={[styles.phaseRow, rtl && styles.rowRtl]}>
            <View>
              <Text style={[styles.phaseName, ta]}>{translate(language, p.phase)}</Text>
              <Text style={[styles.phaseDates, ta]}>{`${fmt(p.first, language, { day: "numeric", month: "short" })} – ${fmt(p.last, language, { day: "numeric", month: "short" })}`}</Text>
            </View>
            <Text style={styles.phaseDays}>{p.days.toLocaleString(language)}</Text>
          </View>
        </View>
      ))}

      {/* How you felt */}
      <View style={[styles.section, { backgroundColor: BRAND.plum }]}>
        <Text style={[styles.h2, { color: "#fff" }, ta]}>{beta(language, "reportHowYouFelt")}</Text>
        <Text style={[styles.body, { color: "#fff", marginBottom: 18 }, ta]}>{beta(language, "reportHowYouFeltBody")}</Text>
        {report.moods.length === 0 ? <Text style={[styles.body, { color: "#fff" }, ta]}>{beta(language, "reportNoMoods")}</Text> : report.moods.map((m) => (
          <View key={m.mood} style={[styles.moodRow, rtl && styles.rowRtl]}>
            <Text style={[styles.moodWord, { color: PHASE_THEME[m.phase].soft, fontSize: 26 + 46 * (m.days / maxMood), lineHeight: 30 + 50 * (m.days / maxMood) }]}>{translateOption(language, moodLabel(m.mood))}</Text>
            <Text style={styles.moodDays}>{dayLabel(m.days)}</Text>
          </View>
        ))}
        <View style={styles.legend}>
          {ORDER.map((p) => (
            <View key={p} style={[styles.legendItem, rtl && styles.rowRtl]}>
              <View style={[styles.legendDot, { backgroundColor: PHASE_THEME[p].soft }]} />
              <Text style={styles.legendText}>{translate(language, p)}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* What your body was saying */}
      <View style={[styles.section, { backgroundColor: BASE_THEME.bg }]}>
        <Text style={[styles.h2, ta]}>{beta(language, "reportBody")}</Text>
        <Text style={[styles.body, { marginBottom: 18 }, ta]}>{beta(language, "reportBodyBody")}</Text>
        <View style={styles.phaseBar}>
          {report.phases.map((p) => <View key={p.phase} style={{ flex: p.days, backgroundColor: PHASE_THEME[p.phase].accent }} />)}
        </View>
        <View style={[styles.barLabels, rtl && styles.rowRtl]}>
          <Text style={styles.small}>{beta(language, "cycleDayShort", { day: 1 })}</Text>
          <Text style={styles.small}>{beta(language, "cycleDayShort", { day: report.length })}</Text>
        </View>
        {report.symptoms.length === 0 ? <Text style={[styles.body, ta]}>{beta(language, "reportNoSymptoms")}</Text> : report.symptoms.map((s) => {
          const logged = new Set(s.dates.map((d) => civilDay(d)! - startDay));
          return (
            <View key={s.symptom} style={{ marginTop: 18 }} testID={`report-symptom-${s.symptom}`}>
              <View style={[styles.symptomHead, rtl && styles.rowRtl]}>
                <Text style={styles.symptomName}>{translateOption(language, s.symptom)}</Text>
                <Text style={styles.small}>{dayLabel(s.dates.length)}</Text>
              </View>
              <View style={[styles.dots, rtl && styles.rowRtl]}>
                {Array.from({ length: report.length }, (_, i) => (
                  <View key={i} style={styles.dotCell}>
                    <View style={logged.has(i) ? styles.dotOn : styles.dotOff} />
                  </View>
                ))}
              </View>
            </View>
          );
        })}
      </View>

      {/* What worked for you */}
      <View style={[styles.section, { backgroundColor: BRAND.blush }]}>
        <Text style={[styles.h2, ta]}>{beta(language, "reportWorked")}</Text>
        {report.helped.length === 0 ? (
          <Text testID="report-nothing-stood-out" style={[styles.body, ta]}>{beta(language, "reportNothingStoodOut")}</Text>
        ) : (
          <>
            <Text style={[styles.body, { marginBottom: 6 }, ta]}>{beta(language, "reportWorkedBody")}</Text>
            {report.helped.map((h, i) => {
              const tip = TIP_LIBRARY.find((t) => t.id === h.tipId);
              const localized = getLocalizedTip(language, h.tipId);
              return (
                <View key={`${h.tipId}-${i}`} style={[styles.worked, i > 0 && styles.workedDivider]} testID={`report-helped-${h.tipId}`}>
                  <PillarIcon pillar={h.pillar} size={84} color={BASE_THEME.dark} />
                  <Text style={[styles.small, { marginTop: 10 }, ta]}>{beta(language, "reportInPhase", { pillar: translate(language, PILLAR_KEYS[h.pillar]), phase: translate(language, h.phase).toLowerCase() })}</Text>
                  <Text style={[styles.workedTip, ta]}>{localized?.nudge ?? tip?.nudge ?? ""}</Text>
                </View>
              );
            })}
          </>
        )}
      </View>

      {/* Close */}
      <View style={[styles.section, { backgroundColor: colours.background, alignItems: "stretch" }]}>
        <Pressable accessibilityRole="button" onPress={onAllReports} style={styles.allButton} testID="report-all">
          <Text style={styles.allButtonText}>{beta(language, "myReports")}</Text>
        </Pressable>
        {report.loggedDays > 0 ? <Text style={[styles.small, { textAlign: "center", marginTop: 14 }]}>{beta(language, report.loggedDays === 1 ? "reportLoggedFromOne" : "reportLoggedFrom", { days: report.loggedDays.toLocaleString(language) })}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { paddingHorizontal: 24, paddingVertical: 36 },
  rtl: { textAlign: "right", writingDirection: "rtl" },
  rowRtl: { flexDirection: "row-reverse" },
  coverTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  coverDates: { fontFamily: FONT_MEDIUM, fontSize: 13, color: BASE_THEME.dark },
  wordmark: { fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 72, lineHeight: 84, color: BASE_THEME.dark, marginTop: 10 },
  coverTitle: { fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 38, lineHeight: 44, color: BASE_THEME.dark, marginTop: 10 },
  coverBody: { fontFamily: FONT_BODY, fontSize: 14, lineHeight: 21, color: BASE_THEME.dark, marginTop: 40 },
  h2: { fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 32, lineHeight: 38, color: BASE_THEME.dark, marginBottom: 10 },
  body: { fontFamily: FONT_BODY, fontSize: 14, lineHeight: 22, color: BASE_THEME.dark },
  small: { fontFamily: FONT_BODY, fontSize: 12, color: BASE_THEME.dark },
  bigRow: { flexDirection: "row", alignItems: "flex-end", gap: 10, marginBottom: 16 },
  bigNumber: { fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 140, lineHeight: 140, color: BASE_THEME.dark },
  bigUnit: { fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 30, color: BASE_THEME.dark, marginBottom: 18 },
  phaseBlock: { paddingHorizontal: 24, paddingVertical: 12 },
  phaseRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  phaseName: { fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 26, color: BASE_THEME.dark },
  phaseDates: { fontFamily: FONT_BODY, fontSize: 12, color: BASE_THEME.dark },
  phaseDays: { fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 40, lineHeight: 44, color: BASE_THEME.dark },
  moodRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 8 },
  moodWord: { fontFamily: FONT_HEADING, fontWeight: "300", flexShrink: 1 },
  moodDays: { fontFamily: FONT_BODY, fontSize: 12, color: "#fff", marginBottom: 8 },
  legend: { flexDirection: "row", flexWrap: "wrap", marginTop: 22, rowGap: 8 },
  legendItem: { width: "50%", flexDirection: "row", alignItems: "center", gap: 8 },
  legendDot: { width: 12, height: 12, borderRadius: 6 },
  legendText: { fontFamily: FONT_BODY, fontSize: 13, color: "#fff" },
  phaseBar: { flexDirection: "row", height: 10, borderRadius: 2, overflow: "hidden" },
  barLabels: { flexDirection: "row", justifyContent: "space-between", marginTop: 6 },
  symptomHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 6 },
  symptomName: { fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 22, color: BASE_THEME.dark },
  dots: { flexDirection: "row" },
  dotCell: { flex: 1, alignItems: "center", justifyContent: "center", height: 12 },
  dotOn: { width: 10, height: 10, borderRadius: 5, backgroundColor: BASE_THEME.dark },
  dotOff: { width: 3, height: 3, borderRadius: 2, backgroundColor: BASE_THEME.muted, opacity: 0.6 },
  worked: { paddingVertical: 22 },
  workedDivider: { borderTopWidth: 1, borderTopColor: BASE_THEME.muted },
  workedTip: { fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 24, lineHeight: 30, color: BASE_THEME.dark, marginTop: 6 },
  allButton: { backgroundColor: BASE_THEME.dark, borderRadius: 30, paddingVertical: 16, alignItems: "center" },
  allButtonText: { fontFamily: FONT_BOLD, fontSize: 14, color: "#fff" },
});
