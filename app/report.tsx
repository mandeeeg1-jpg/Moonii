import React from "react";
import { ScrollView, View, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import LoadingState from "@/components/LoadingState";
import BrandLockup from "@/components/BrandLockup";
import CycleReportView from "@/components/CycleReportView";
import ReportCovers from "@/components/ReportCovers";
import { useCycle } from "@/context/CycleContext";
import { PHASE_THEME } from "@/lib/phaseTheme";
import { localDateKey } from "@/lib/cycleCalendar";
import { cycleReports } from "@/lib/cycleHistory";
import { TIP_LIBRARY } from "@/data/tipLibrary";
import { useIsDesktop, desktopContentStyle, DESKTOP_READING_WIDTH } from "@/lib/layout";

/**
 * Cycle report (beta v1): one magazine-style report per full cycle, from the
 * first day of one period to the day before the next.
 * /report?start=YYYY-MM-DD opens that cycle's report; /report lists them.
 */
export default function ReportScreen() {
  const insets = useSafeAreaInsets();
  const isDesktop = useIsDesktop();
  const router = useRouter();
  const params = useLocalSearchParams<{ start?: string }>();
  const { ready, hasOnboarded, settings, currentPhase, getAllLogs, extras } = useCycle();
  if (!ready) return <LoadingState language={settings?.language} />;
  if (!hasOnboarded) return <Redirect href="/onboarding" />;
  const reports = cycleReports(localDateKey(), extras, settings, getAllLogs(), (id) => TIP_LIBRARY.find((t) => t.id === id)?.pillar);
  const index = params.start ? reports.findIndex((r) => r.start === params.start) : -1;

  if (index >= 0) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: PHASE_THEME[currentPhase].bg }} contentContainerStyle={[{ paddingTop: insets.top, paddingBottom: 40 }, desktopContentStyle(isDesktop, DESKTOP_READING_WIDTH)]}>
        <CycleReportView
          report={reports[index]}
          previous={reports[index + 1]}
          language={settings.language}
          onClose={() => router.replace("/cycle")}
          onAllReports={() => router.replace("/report")}
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: PHASE_THEME[currentPhase].bg }} contentContainerStyle={[{ paddingTop: insets.top + 24, paddingHorizontal: 22, paddingBottom: 40 }, desktopContentStyle(isDesktop, DESKTOP_READING_WIDTH)]}>
      <BrandLockup />
      <View style={styles.gap} />
      <ReportCovers reports={reports} language={settings.language} cardColor={PHASE_THEME[currentPhase].card} onOpen={(start) => router.push({ pathname: "/report", params: { start } })} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({ gap: { height: 14 } });
