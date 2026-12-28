import React from "react";
import LoadingState from "@/components/LoadingState";
import { BASE_THEME, PHASE_THEME } from "@/lib/phaseTheme";
import BrandLockup from "@/components/BrandLockup";
import { ScrollView, Text, StyleSheet, View, Image } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect } from "expo-router";
import { useCycle } from "@/context/CycleContext";
import { translate, isRTL } from "@/lib/i18n";
import { beta } from "@/lib/betaLabels";
import { COMMUNITY_ARTWORK } from "@/lib/iconRegistry";
import { FONT_HEADING } from "@/lib/fonts";
import { useIsDesktop, desktopContentStyle, DESKTOP_READING_WIDTH } from "@/lib/layout";

/** Community (beta v1): a simple placeholder. The full Community page is
 * designed after the beta; articles stay in data/articles.ts until then. */
export default function CommunityScreen() {
  const insets = useSafeAreaInsets();
  const isDesktop = useIsDesktop();
  const { ready, hasOnboarded, settings, currentPhase } = useCycle();
  if (!ready) return <LoadingState language={settings?.language} />;
  if (!hasOnboarded) return <Redirect href="/onboarding" />;
  const rtl = isRTL(settings.language);
  const theme = PHASE_THEME[currentPhase];

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.bg }]}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 24 }, desktopContentStyle(isDesktop, DESKTOP_READING_WIDTH)]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.column}>
        <BrandLockup />
        <Text style={[styles.heading, { color: theme.dark }, rtl && styles.rtlText]}>{translate(settings.language, "nav_community")}</Text>
        <View testID="community-coming-soon" style={[styles.artworkCard, { backgroundColor: theme.soft }]}>
          <Image source={COMMUNITY_ARTWORK} style={styles.artwork} resizeMode="contain" accessibilityLabel={translate(settings.language, "nav_community")} />
          <Text style={[styles.comingSoon, { color: theme.dark }]}>{beta(settings.language, "articlesComingSoon")}</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BASE_THEME.bg },
  content: { paddingHorizontal: 22, paddingBottom: 40, alignItems: "center" },
  column: { width: "100%", maxWidth: 720 },
  rtlText: { textAlign: "right", writingDirection: "rtl" },
  heading: { fontSize: 32, fontFamily: FONT_HEADING, fontWeight: "300", marginTop: 5, marginBottom: 18 },
  artworkCard: { borderRadius: 22, paddingVertical: 36, paddingHorizontal: 24, alignItems: "center", gap: 18 },
  artwork: { width: 200, height: 200 },
  comingSoon: { fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 28, textAlign: "center" },
});
