import React, { useEffect, useState } from "react";
import { Modal, View, Text, Pressable, StyleSheet, ScrollView, Image, Platform } from "react-native";
import { BASE_THEME, BRAND } from "@/lib/phaseTheme";
import { beta, type BetaLabel } from "@/lib/betaLabels";
import { FONT_BODY, FONT_BOLD, FONT_HEADING, FONT_MEDIUM } from "@/lib/fonts";
import { canPromptInstall, installPlatform, isInstalled, isIosSafari, onInstallAvailabilityChange, promptInstall } from "@/lib/pwa";

/**
 * First-open install steps (beta v1). Shown when moonii is opened in a phone
 * browser rather than from the home-screen icon. "Not now" hides it for this
 * visit; it comes back next time until moonii is installed.
 */
export default function InstallPrompt({ language }: { language: string }) {
  const platform = installPlatform();
  const [visible, setVisible] = useState(false);
  const [canPrompt, setCanPrompt] = useState(canPromptInstall());

  useEffect(() => {
    if (Platform.OS !== "web") return;
    if (platform === "other" || isInstalled()) return;
    setVisible(true);
    return onInstallAvailabilityChange(() => {
      setCanPrompt(canPromptInstall());
      if (isInstalled()) setVisible(false);
    });
  }, []);

  if (!visible) return null;
  const steps: BetaLabel[] = platform === "ios"
    ? ["installIosStep1", "installIosStep2", "installIosStep3"]
    : ["installAndroidStep1", "installAndroidStep2", "installAndroidStep3"];

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => setVisible(false)}>
      <View style={styles.backdrop}>
        <View testID="install-prompt" style={styles.sheet}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <Image source={{ uri: "/icons/icon-192.png" }} style={styles.icon} />
            <Text style={styles.title}>{beta(language, "installTitle")}</Text>
            <Text style={styles.body}>{beta(language, "installBody")}</Text>
            {platform === "ios" && !isIosSafari() ? <Text testID="install-not-safari" style={[styles.body, styles.warn]}>{beta(language, "installIosNotSafari")}</Text> : null}
            {platform === "android" && canPrompt ? (
              <Pressable testID="install-android-button" accessibilityRole="button" onPress={async () => { if (await promptInstall()) setVisible(false); }} style={styles.primary}>
                <Text style={styles.primaryText}>{beta(language, "installAndroidButton")}</Text>
              </Pressable>
            ) : null}
            {steps.map((key, i) => (
              <View key={key} style={styles.step}>
                <View style={styles.num}><Text style={styles.numText}>{i + 1}</Text></View>
                <Text style={styles.stepText}>{beta(language, key)}</Text>
              </View>
            ))}
            <Text style={[styles.body, { marginTop: 6 }]}>{beta(language, "installAfter")}</Text>
            <Pressable testID="install-not-now" accessibilityRole="button" onPress={() => setVisible(false)} style={styles.secondary}>
              <Text style={styles.secondaryText}>{beta(language, "notNow")}</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(26,16,21,0.45)", justifyContent: "flex-end" },
  sheet: { backgroundColor: BRAND.cream, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 32, maxHeight: "92%" },
  icon: { width: 72, height: 72, borderRadius: 18, alignSelf: "center", marginBottom: 12 },
  title: { fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 30, lineHeight: 36, color: BASE_THEME.dark, textAlign: "center" },
  body: { fontFamily: FONT_BODY, fontSize: 14, lineHeight: 21, color: BASE_THEME.dark, textAlign: "center", marginTop: 8, marginBottom: 10 },
  warn: { backgroundColor: BRAND.blush, borderRadius: 12, padding: 12, textAlign: "left" },
  step: { flexDirection: "row", gap: 12, alignItems: "flex-start", marginTop: 12 },
  num: { width: 28, height: 28, borderRadius: 14, backgroundColor: BASE_THEME.ink, alignItems: "center", justifyContent: "center" },
  numText: { fontFamily: FONT_BOLD, color: "#fff", fontSize: 13 },
  stepText: { flex: 1, fontFamily: FONT_MEDIUM, fontSize: 14, lineHeight: 21, color: BASE_THEME.dark },
  primary: { backgroundColor: BASE_THEME.ink, borderRadius: 30, paddingVertical: 15, alignItems: "center", marginTop: 6, marginBottom: 4 },
  primaryText: { fontFamily: FONT_BOLD, color: "#fff", fontSize: 15 },
  secondary: { borderRadius: 30, paddingVertical: 14, alignItems: "center", marginTop: 14, borderWidth: 1, borderColor: BASE_THEME.soft },
  secondaryText: { fontFamily: FONT_MEDIUM, fontSize: 14, color: BASE_THEME.ink },
});
