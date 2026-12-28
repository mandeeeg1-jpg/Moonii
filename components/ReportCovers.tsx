import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { BASE_THEME } from "@/lib/phaseTheme";
import { beta } from "@/lib/betaLabels";
import { isRTL } from "@/lib/i18n";
import { FONT_BODY, FONT_HEADING, FONT_MEDIUM } from "@/lib/fonts";
import { Circles, coverColours, dateRange } from "@/components/CycleReportView";
import type { CycleReport } from "@/lib/cycleHistory";

/** My reports: past cycle reports as covers, newest first (Cycle tab). */
export default function ReportCovers({ reports, language, onOpen, cardColor }: { reports: CycleReport[]; language: string; onOpen: (start: string) => void; cardColor: string }) {
  const rtl = isRTL(language);
  return (
    <View testID="my-reports" style={{ marginBottom: 22 }}>
      <Text style={[styles.heading, rtl && styles.rtl]}>{beta(language, "myReports")}</Text>
      {reports.length === 0 ? (
        <View style={[styles.empty, { backgroundColor: cardColor }]}><Text style={[styles.body, rtl && styles.rtl]}>{beta(language, "myReportsEmpty")}</Text></View>
      ) : (
        <View style={styles.grid}>
          {reports.map((r) => {
            const c = coverColours(r);
            return (
              <Pressable key={r.start} testID={`report-cover-${r.start}`} accessibilityRole="button" accessibilityLabel={`${beta(language, "openReport")} · ${dateRange(r, language)}`} onPress={() => onOpen(r.start)} style={({ pressed }) => [styles.cover, { backgroundColor: c.background, opacity: pressed ? 0.85 : 1 }]}>
                <Text style={styles.coverWord}>moonii</Text>
                <View style={{ alignItems: "center", marginVertical: 6 }}><Circles size={96} fills={c.circles} /></View>
                <Text style={styles.coverDates}>{dateRange(r, language)}</Text>
                <Text style={styles.coverDays}>{`${r.length.toLocaleString(language)} ${beta(language, "daysWord")}`}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 26, lineHeight: 30, color: BASE_THEME.dark, marginBottom: 10 },
  rtl: { textAlign: "right", writingDirection: "rtl" },
  empty: { borderRadius: 20, padding: 18 },
  body: { fontFamily: FONT_BODY, fontSize: 13, lineHeight: 20, color: BASE_THEME.dark },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  cover: { width: "47%", aspectRatio: 0.72, borderRadius: 16, padding: 14, justifyContent: "space-between" },
  coverWord: { fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 24, color: BASE_THEME.dark },
  coverDates: { fontFamily: FONT_MEDIUM, fontSize: 11, color: BASE_THEME.dark },
  coverDays: { fontFamily: FONT_BODY, fontSize: 11, color: BASE_THEME.dark },
});
