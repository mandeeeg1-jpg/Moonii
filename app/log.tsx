import { BASE_THEME, GLASS_SURFACE, PHASE_THEME } from "@/lib/phaseTheme";
import LoadingState from "@/components/LoadingState";
import React from "react";
import BrandLockup from "@/components/BrandLockup";
import MoodFace from "@/components/MoodFace";
import { ScrollView, Text, View, StyleSheet, TouchableOpacity, Pressable, Modal } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect } from "expo-router";
import { useCycle, type Phase, type DailyLog } from "@/context/CycleContext";
import { translate, translateOption, isRTL } from "@/lib/i18n";
import { LogModal, ENERGY_LEVELS } from "@/app/index";
import { cycleDayForDate, phaseForCycleDay, moodLabel, localDateKey } from "@/lib/cycleCalendar";
import { completionLabel } from "@/lib/mooniiCompletionLabels";
import { onboardingText } from "@/lib/onboardingI18n";
import { beta } from "@/lib/betaLabels";
import { FONT_BODY, FONT_BOLD, FONT_HEADING, FONT_MEDIUM } from "@/lib/fonts";
import { useIsDesktop, desktopContentStyle, DESKTOP_READING_WIDTH } from "@/lib/layout";

const PHASES: Phase[] = ["menstrual", "follicular", "ovulatory", "luteal"];
const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

function formatLogDate(date: string, language?: string): string {
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  try {
    return parsed.toLocaleDateString(language || undefined, { weekday: "short", day: "numeric", month: "long", year: "numeric" });
  } catch {
    return date;
  }
}

function keyFor(y: number, m: number, d: number) {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function hasContent(entry?: DailyLog) {
  return !!(entry && (entry.moods?.length || entry.energy || entry.sleep || entry.movement?.length || entry.nourishment?.length || entry.symptoms?.length || entry.notes?.trim()));
}

/**
 * Log (beta v1): a monthly calendar (week starts Monday, each day coloured by
 * phase, logged days show a mood icon, future days dashed, today outlined)
 * and My journal (entries day by day). Tapping a past day opens its card, or
 * lets her log a missed day.
 */
export default function LogScreen() {
  const insets = useSafeAreaInsets();
  const isDesktop = useIsDesktop();
  const { ready, hasOnboarded, settings, currentPhase, getAllLogs, getLog, saveLog, deleteLog } = useCycle();
  const now = new Date();
  const today = localDateKey();
  const [tab, setTab] = React.useState<"calendar" | "journal">("calendar");
  const [year, setYear] = React.useState(now.getFullYear());
  const [month, setMonth] = React.useState(now.getMonth());
  const [openDay, setOpenDay] = React.useState<string | null>(null);
  const [editingDate, setEditingDate] = React.useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState("");

  if (!ready) return <LoadingState language={settings?.language} />;
  if (!hasOnboarded) return <Redirect href="/onboarding" />;

  const lang = settings.language;
  const rtl = isRTL(lang);
  const theme = PHASE_THEME[currentPhase];
  const logs = getAllLogs();
  const phaseOf = (date: string): Phase | null => {
    const day = cycleDayForDate(date, settings.lastPeriodStart, settings.cycleLength);
    return day === null ? null : phaseForCycleDay(day, settings.cycleLength, settings.periodLength);
  };
  const cycleDayOf = (date: string) => cycleDayForDate(date, settings.lastPeriodStart, settings.cycleLength);
  const editPhase = (editingDate && phaseOf(editingDate)) || currentPhase;

  // Calendar grid, Monday first.
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const cells: (number | null)[] = [...Array(offset).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  const monthTitle = `${translate(lang, `month_${month}`)} ${year}`;
  const moveMonth = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

  const journal = Object.entries(logs).filter(([, e]) => hasContent(e)).sort(([a], [b]) => b.localeCompare(a));
  const open = openDay ? logs[openDay] : undefined;
  const openPhase = openDay ? phaseOf(openDay) : null;
  const openIsFuture = !!openDay && openDay > today;
  const moodTitle = (entry?: DailyLog) => entry?.moods?.length ? entry.moods.map((m) => translateOption(lang, moodLabel(m))).join(", ") : translate(lang, "log_saved");
  const tags = (entry: DailyLog) => [
    entry.energy ? beta(lang, "energyTag", { value: translateOption(lang, ENERGY_LEVELS[entry.energy - 1] ?? "") }) : null,
    entry.sleep ? beta(lang, "sleepTag", { value: translateOption(lang, entry.sleep) }) : null,
    ...(entry.nourishment ?? []).map((v) => translateOption(lang, v)),
    ...(entry.symptoms ?? []).filter((v) => v !== "None").map((v) => translateOption(lang, v)),
  ].filter((t): t is string => !!t);
  const subline = (date: string, withDate: boolean) => {
    const p = phaseOf(date), d = cycleDayOf(date);
    return [p ? translate(lang, p) : null, d ? beta(lang, "cycleDayShort", { day: d }) : null, withDate ? formatLogDate(date, lang) : null].filter(Boolean).join(" · ");
  };

  return (
    <ScrollView style={[styles.screen, { backgroundColor: theme.bg }]} contentContainerStyle={[{ paddingTop: insets.top + 24, paddingHorizontal: 22, paddingBottom: 36 }, desktopContentStyle(isDesktop, DESKTOP_READING_WIDTH)]}>
      <BrandLockup />
      <Text style={[styles.heading, rtl && styles.rtlText]}>{translate(lang, "daily_log")}</Text>
      <TouchableOpacity testID="log-today" style={[styles.addButton, { backgroundColor: theme.ink, shadowColor: theme.accent }]} onPress={() => setEditingDate(today)}>
        <Text style={styles.addButtonText}>{translate(lang, "today_log")}</Text>
      </TouchableOpacity>

      <View style={[styles.tabs, { backgroundColor: theme.soft }, rtl && styles.rowRtl]}>
        {(["calendar", "journal"] as const).map((t) => (
          <Pressable key={t} testID={`log-tab-${t}`} accessibilityRole="tab" accessibilityState={{ selected: tab === t }} onPress={() => setTab(t)} style={[styles.tab, tab === t && { backgroundColor: theme.card }]}>
            <Text style={[styles.tabText, { color: tab === t ? theme.dark : theme.ink }]}>{beta(lang, t === "calendar" ? "logCalendar" : "myJournal")}</Text>
          </Pressable>
        ))}
      </View>

      {tab === "calendar" ? (
        <View testID="log-calendar" style={[styles.card, { backgroundColor: theme.card, shadowColor: theme.accent }]}>
          <View style={[styles.monthRow, rtl && styles.rowRtl]}>
            <TouchableOpacity testID="log-prev-month" accessibilityRole="button" accessibilityLabel={completionLabel(lang, "previousMonth")} onPress={() => moveMonth(-1)} style={[styles.arrow, { backgroundColor: theme.soft }]}><Feather name={rtl ? "chevron-right" : "chevron-left"} size={20} color={theme.dark} /></TouchableOpacity>
            <Text testID="log-month-title" style={styles.monthTitle}>{monthTitle}</Text>
            <TouchableOpacity testID="log-next-month" accessibilityRole="button" accessibilityLabel={completionLabel(lang, "nextMonth")} onPress={() => moveMonth(1)} style={[styles.arrow, { backgroundColor: theme.soft }]}><Feather name={rtl ? "chevron-left" : "chevron-right"} size={20} color={theme.dark} /></TouchableOpacity>
          </View>
          <View style={[styles.weekRow, rtl && styles.rowRtl]}>
            {WEEKDAYS.map((w) => <Text key={w} style={styles.weekDay}>{translate(lang, `weekday_${w}`)}</Text>)}
          </View>
          {weeks.map((week, wi) => (
            <View key={wi} style={[styles.weekRow, rtl && styles.rowRtl]}>
              {week.map((d, di) => {
                if (d === null) return <View key={di} style={styles.cell} />;
                const key = keyFor(year, month, d);
                const p = phaseOf(key);
                const entry = logs[key];
                const future = key > today;
                const isToday = key === today;
                const pt = p ? PHASE_THEME[p] : null;
                return (
                  <Pressable key={di} testID={`log-day-${key}`} accessibilityRole="button" accessibilityLabel={`${formatLogDate(key, lang)}${p ? ` · ${translate(lang, p)}` : ""}`} onPress={() => { setConfirmDelete(false); setDeleteError(""); setOpenDay(key); }} style={styles.cell}>
                    <View style={[
                      styles.day,
                      { backgroundColor: pt ? (future ? pt.bg : pt.soft) : "transparent" },
                      future && { borderStyle: "dashed", borderColor: pt?.accent ?? BASE_THEME.muted, borderWidth: 1.5 },
                      isToday && { borderColor: BASE_THEME.dark, borderWidth: 2 },
                    ]}>
                      <Text style={[styles.dayNum, future && { color: BASE_THEME.muted }]}>{d.toLocaleString(lang)}</Text>
                      {hasContent(entry) ? (entry?.moods?.[0] ? <MoodFace mood={entry.moods[0]} size={16} color={pt?.ink ?? BASE_THEME.dark} /> : <View style={[styles.loggedDot, { backgroundColor: pt?.ink ?? BASE_THEME.dark }]} />) : <View style={{ height: 16 }} />}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
          <View style={[styles.key, rtl && styles.rowRtl]}>
            {PHASES.map((p) => (
              <View key={p} style={[styles.keyItem, rtl && styles.rowRtl]}>
                <View style={[styles.keySwatch, { backgroundColor: PHASE_THEME[p].soft, borderColor: PHASE_THEME[p].accent }]} />
                <Text style={styles.keyText}>{translate(lang, p)}</Text>
              </View>
            ))}
            <View style={[styles.keyItem, rtl && styles.rowRtl]}>
              <View style={[styles.keySwatch, { borderStyle: "dashed", borderWidth: 1.5, borderColor: BASE_THEME.muted }]} />
              <Text style={styles.keyText}>{beta(lang, "estimatedKey")}</Text>
            </View>
            <View style={[styles.keyItem, rtl && styles.rowRtl]}>
              <View style={[styles.keySwatch, { borderWidth: 2, borderColor: BASE_THEME.dark }]} />
              <Text style={styles.keyText}>{beta(lang, "todayKey")}</Text>
            </View>
          </View>
        </View>
      ) : (
        <View testID="log-journal">
          <Text style={[styles.journalHeading, rtl && styles.rtlText]}>{beta(lang, "myJournal")}</Text>
          <Text style={[styles.journalSub, rtl && styles.rtlText]}>{beta(lang, "journalSub")}</Text>
          {journal.length === 0 ? (
            <View style={[styles.card, { backgroundColor: theme.card }]}><Text style={[styles.body, rtl && styles.rtlText]}>{beta(lang, "journalEmpty")}</Text></View>
          ) : journal.map(([date, entry]) => {
            const p = phaseOf(date);
            const d = cycleDayOf(date);
            return (
              <Pressable key={date} testID={`journal-${date}`} onPress={() => setOpenDay(date)} style={[styles.card, { backgroundColor: theme.card, shadowColor: theme.accent }]}>
                <View style={[styles.journalTop, rtl && styles.rowRtl]}>
                  <Text style={styles.date}>{formatLogDate(date, lang)}</Text>
                  {p ? <View style={[styles.phasePill, { backgroundColor: PHASE_THEME[p].pill }]}><Text style={[styles.phasePillText, { color: PHASE_THEME[p].ink }]}>{translate(lang, p)}{d ? ` · ${beta(lang, "cycleDayShort", { day: d })}` : ""}</Text></View> : null}
                </View>
                <View style={[styles.journalMood, rtl && styles.rowRtl]}>
                  {entry.moods?.[0] ? <MoodFace mood={entry.moods[0]} size={22} color={p ? PHASE_THEME[p].ink : BASE_THEME.dark} /> : null}
                  <Text style={[styles.moodText, rtl && styles.rtlText]}>{moodTitle(entry)}</Text>
                </View>
                {entry.energy || entry.sleep ? (
                  <Text style={[styles.body, rtl && styles.rtlText]}>
                    {[entry.energy ? beta(lang, "energyTag", { value: translateOption(lang, ENERGY_LEVELS[entry.energy - 1] ?? "") }) : null, entry.sleep ? beta(lang, "sleepTag", { value: translateOption(lang, entry.sleep) }) : null].filter(Boolean).join(" · ")}
                  </Text>
                ) : null}
                {entry.notes?.trim() ? <Text style={[styles.note, rtl && styles.rtlText]}>{entry.notes}</Text> : null}
              </Pressable>
            );
          })}
        </View>
      )}

      {/* Day card */}
      <Modal visible={openDay !== null} transparent animationType="fade" onRequestClose={() => setOpenDay(null)}>
        <View style={styles.backdrop}>
          <View testID="day-card" style={[styles.sheet, { backgroundColor: openPhase ? PHASE_THEME[openPhase].bg : theme.bg }]}>
            <View style={[styles.sheetTop, rtl && styles.rowRtl]}>
              {hasContent(open) && !openIsFuture ? (
                <View style={[styles.sheetIcons, rtl && styles.rowRtl]}>
                  <TouchableOpacity testID="day-card-edit" accessibilityRole="button" accessibilityLabel={beta(lang, "editEntry")} onPress={() => { const d = openDay; setOpenDay(null); setEditingDate(d); }} style={styles.iconBtn}><Feather name="edit-2" size={17} color={BASE_THEME.dark} /></TouchableOpacity>
                  <TouchableOpacity testID="day-card-delete" accessibilityRole="button" accessibilityLabel={beta(lang, "deleteEntry")} onPress={() => setConfirmDelete(true)} style={styles.iconBtn}><Feather name="trash-2" size={17} color={BASE_THEME.dark} /></TouchableOpacity>
                </View>
              ) : <View />}
              <TouchableOpacity testID="day-card-close" accessibilityRole="button" accessibilityLabel={beta(lang, "close")} onPress={() => setOpenDay(null)} style={styles.iconBtn}><Feather name="x" size={19} color={BASE_THEME.dark} /></TouchableOpacity>
            </View>
            {openDay ? (
              <>
                <Text style={[styles.sheetTitle, rtl && styles.rtlText]}>{hasContent(open) ? moodTitle(open) : formatLogDate(openDay, lang)}</Text>
                <Text style={[styles.sheetSub, rtl && styles.rtlText]}>{subline(openDay, hasContent(open))}</Text>
                {hasContent(open) && open ? (
                  <>
                    <View style={[styles.tags, rtl && styles.rowRtl]}>
                      {tags(open).map((t) => <View key={t} style={[styles.tag, { backgroundColor: openPhase ? PHASE_THEME[openPhase].pill : theme.pill }]}><Text style={styles.tagText}>{t}</Text></View>)}
                    </View>
                    {open.notes?.trim() ? (
                      <>
                        <Text style={[styles.noteLabel, rtl && styles.rtlText]}>{beta(lang, "journalNote")}</Text>
                        <Text style={[styles.note, rtl && styles.rtlText]}>{open.notes}</Text>
                      </>
                    ) : null}
                    {confirmDelete ? (
                      <View style={styles.confirm}>
                        <Text style={[styles.body, rtl && styles.rtlText]}>{translate(lang, "delete_log_message")}</Text>
                        {deleteError ? <Text accessibilityRole="alert" style={styles.body}>{deleteError}</Text> : null}
                        <View style={[styles.confirmRow, rtl && styles.rowRtl]}>
                          <TouchableOpacity onPress={() => setConfirmDelete(false)} style={[styles.smallBtn, { backgroundColor: theme.soft }]}><Text style={styles.smallBtnText}>{translate(lang, "cancel")}</Text></TouchableOpacity>
                          <TouchableOpacity testID="day-card-confirm-delete" disabled={deleting} onPress={async () => { setDeleting(true); setDeleteError(""); try { await deleteLog(openDay); setConfirmDelete(false); setOpenDay(null); } catch { setDeleteError(onboardingText(lang, "genericError")); } finally { setDeleting(false); } }} style={[styles.smallBtn, { backgroundColor: theme.pill }]}><Text style={[styles.smallBtnText, { color: theme.ink }]}>{translate(lang, "delete")}</Text></TouchableOpacity>
                        </View>
                      </View>
                    ) : null}
                  </>
                ) : openIsFuture ? (
                  <Text style={[styles.body, rtl && styles.rtlText]}>{beta(lang, "futureDay")}</Text>
                ) : (
                  <>
                    <Text style={[styles.body, rtl && styles.rtlText]}>{beta(lang, "noEntryForDay")}</Text>
                    <TouchableOpacity testID="day-card-add" accessibilityRole="button" onPress={() => { const d = openDay; setOpenDay(null); setEditingDate(d); }} style={[styles.addButton, { backgroundColor: openPhase ? PHASE_THEME[openPhase].ink : theme.ink, marginTop: 14, marginBottom: 0 }]}>
                      <Text style={styles.addButtonText}>{beta(lang, "addForDay")}</Text>
                    </TouchableOpacity>
                  </>
                )}
              </>
            ) : null}
          </View>
        </View>
      </Modal>

      <LogModal
        visible={editingDate !== null}
        phaseColor={PHASE_THEME[editPhase].ink}
        phase={editPhase}
        language={lang}
        onClose={() => setEditingDate(null)}
        onSave={(data: DailyLog) => (editingDate ? saveLog(editingDate, data) : Promise.resolve())}
        initialLog={editingDate ? getLog(editingDate) : undefined}
        title={editingDate && editingDate !== today ? formatLogDate(editingDate, lang) : undefined}
        saveLabel={editingDate && editingDate !== today ? completionLabel(lang, "save") : undefined}
        date={editingDate ?? undefined}
        cycleDay={editingDate ? cycleDayOf(editingDate) : null}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BASE_THEME.bg },
  rtlText: { textAlign: "right", writingDirection: "rtl" },
  rowRtl: { flexDirection: "row-reverse" },
  heading: { color: BASE_THEME.dark, fontSize: 34, fontFamily: FONT_HEADING, fontWeight: "300", marginTop: 5, marginBottom: 18 },
  card: { ...GLASS_SURFACE, shadowColor: BASE_THEME.accent, shadowOpacity: 0.06, shadowRadius: 20, shadowOffset: { width: 0, height: 4 }, elevation: 2, borderWidth: 1, borderColor: BASE_THEME.border, backgroundColor: BASE_THEME.card, borderRadius: 20, padding: 16, marginBottom: 14 },
  addButton: { backgroundColor: BASE_THEME.ink, borderRadius: 50, padding: 15, alignItems: "center", marginBottom: 16, shadowColor: BASE_THEME.accent, shadowOpacity: 0.22, shadowRadius: 14, shadowOffset: { width: 0, height: 5 }, elevation: 3 },
  addButtonText: { color: "#fff", fontFamily: FONT_BOLD, fontSize: 13 },
  tabs: { flexDirection: "row", borderRadius: 14, padding: 4, marginBottom: 14 },
  tab: { flex: 1, borderRadius: 11, paddingVertical: 10, alignItems: "center" },
  tabText: { fontFamily: FONT_MEDIUM, fontSize: 13 },
  monthRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  arrow: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  monthTitle: { fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 24, color: BASE_THEME.dark },
  weekRow: { flexDirection: "row" },
  weekDay: { flex: 1, textAlign: "center", fontFamily: FONT_MEDIUM, fontSize: 10, color: BASE_THEME.muted, marginBottom: 4 },
  cell: { flex: 1, padding: 2, minWidth: 0 },
  day: { minHeight: 48, borderRadius: 12, borderWidth: 1.5, borderColor: "transparent", alignItems: "center", justifyContent: "center", gap: 2 },
  dayNum: { fontFamily: FONT_BODY, fontSize: 12, color: BASE_THEME.dark },
  loggedDot: { width: 6, height: 6, borderRadius: 3, marginVertical: 5 },
  key: { flexDirection: "row", flexWrap: "wrap", marginTop: 14, rowGap: 8 },
  keyItem: { width: "50%", flexDirection: "row", alignItems: "center", gap: 8 },
  keySwatch: { width: 16, height: 16, borderRadius: 5, borderWidth: 1 },
  keyText: { fontFamily: FONT_BODY, fontSize: 11, color: BASE_THEME.dark },
  journalHeading: { fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 24, color: BASE_THEME.dark, marginTop: 4 },
  journalSub: { fontFamily: FONT_BODY, fontStyle: "italic", fontSize: 12, color: BASE_THEME.muted, marginBottom: 16 },
  journalTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 8 },
  phasePill: { borderRadius: 50, paddingHorizontal: 10, paddingVertical: 4 },
  phasePillText: { fontFamily: FONT_MEDIUM, fontSize: 11 },
  journalMood: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  moodText: { fontFamily: FONT_MEDIUM, fontSize: 14, color: BASE_THEME.dark, flexShrink: 1 },
  date: { color: BASE_THEME.dark, fontFamily: FONT_BOLD, fontSize: 13, flexShrink: 1 },
  body: { color: BASE_THEME.muted, fontFamily: FONT_BODY, fontSize: 13, lineHeight: 21, marginTop: 3 },
  note: { color: BASE_THEME.dark, fontFamily: FONT_BODY, fontSize: 13, lineHeight: 21, marginTop: 6 },
  noteLabel: { fontFamily: FONT_BOLD, fontSize: 11, color: BASE_THEME.muted, marginTop: 16 },
  backdrop: { flex: 1, backgroundColor: "rgba(26,16,21,0.35)", justifyContent: "center", padding: 18 },
  sheet: { borderRadius: 22, padding: 18, maxHeight: "85%" },
  sheetTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sheetIcons: { flexDirection: "row", gap: 6 },
  iconBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.7)" },
  sheetTitle: { fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 30, lineHeight: 36, color: BASE_THEME.dark, marginTop: 8 },
  sheetSub: { fontFamily: FONT_BODY, fontSize: 12, color: BASE_THEME.muted, marginTop: 2, marginBottom: 12 },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tag: { borderRadius: 50, paddingHorizontal: 10, paddingVertical: 5 },
  tagText: { fontFamily: FONT_MEDIUM, fontSize: 12, color: BASE_THEME.dark },
  confirm: { marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: BASE_THEME.pill },
  confirmRow: { flexDirection: "row", justifyContent: "flex-end", gap: 8, marginTop: 10 },
  smallBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 },
  smallBtnText: { fontFamily: FONT_MEDIUM, fontSize: 12, color: BASE_THEME.dark },
});
