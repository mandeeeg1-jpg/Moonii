import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import BrandLockup from "@/components/BrandLockup";
import { BASE_THEME } from "@/lib/phaseTheme";
import { FONT_BODY, FONT_BOLD, FONT_HEADING } from "@/lib/fonts";
import { useIsDesktop, desktopContentStyle, DESKTOP_READING_WIDTH } from "@/lib/layout";
import { LEGAL_DATE, type LegalBlock } from "@/lib/legal";

/** Read-only page for the Privacy Policy or the Beta Tester Agreement (English). */
export default function LegalPage({ title, blocks, testID }: { title: string; blocks: LegalBlock[]; testID: string }) {
  const insets = useSafeAreaInsets();
  const isDesktop = useIsDesktop();
  // Tabs send "back" to Home, so return to the page the link was opened from.
  const { from } = useLocalSearchParams<{ from?: string }>();
  const back = () => router.replace((typeof from === "string" && from.startsWith("/") ? from : "/onboarding") as never);
  return (
    <ScrollView testID={testID} style={{ flex: 1, backgroundColor: "#fdf0f5" }} contentContainerStyle={[{ paddingTop: insets.top + 24, paddingHorizontal: 24, paddingBottom: 56 }, desktopContentStyle(isDesktop, DESKTOP_READING_WIDTH)]}>
      <View style={styles.top}>
        <BrandLockup />
        <Pressable testID="legal-back" accessibilityRole="button" accessibilityLabel="Back" onPress={back} style={styles.close}><Feather name="x" size={18} color={BASE_THEME.dark} /></Pressable>
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.meta}>moonii beta · {LEGAL_DATE}</Text>
      {blocks.map((b, i) => (
        <View key={i}>
          {b.h ? <Text style={styles.h}>{b.h}</Text> : null}
          {b.strong || b.p ? <Text style={styles.p}>{b.strong ? <Text style={styles.strong}>{b.strong} </Text> : null}{b.p}</Text> : null}
          {b.list?.map((item) => (
            <View key={item} style={styles.li}><Text style={styles.bullet}>•</Text><Text style={[styles.p, styles.liText]}>{boldLabel(item)}</Text></View>
          ))}
          {b.ordered?.map((item, n) => (
            <View key={item.title} style={styles.li}><Text style={styles.bullet}>{n + 1}.</Text><Text style={[styles.p, styles.liText]}><Text style={styles.strong}>{item.title} </Text>{item.body}</Text></View>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

// "Account information: name, …" → the label is bold, as in the policy doc.
function boldLabel(item: string) {
  const m = item.match(/^([A-Z][A-Za-z ]{2,30}:)\s(.*)$/);
  return m ? <><Text style={styles.strong}>{m[1]} </Text>{m[2]}</> : item;
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  close: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "#fff" },
  title: { fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 34, color: BASE_THEME.dark, marginTop: 14 },
  meta: { fontFamily: FONT_BODY, fontSize: 12, color: BASE_THEME.muted, marginBottom: 14 },
  h: { fontFamily: FONT_BOLD, fontSize: 15, color: BASE_THEME.dark, marginTop: 18, marginBottom: 6 },
  p: { fontFamily: FONT_BODY, fontSize: 14, lineHeight: 22, color: BASE_THEME.dark, marginBottom: 8 },
  strong: { fontFamily: FONT_BOLD },
  li: { flexDirection: "row", gap: 8, paddingLeft: 4 },
  bullet: { fontFamily: FONT_BODY, fontSize: 14, lineHeight: 22, color: BASE_THEME.dark, minWidth: 18 },
  liText: { flex: 1 },
});
