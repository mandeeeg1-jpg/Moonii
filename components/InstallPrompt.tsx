import React, { useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet, ScrollView, Image, Platform } from "react-native";
import { BASE_THEME, BRAND } from "@/lib/phaseTheme";
import { beta, type BetaLabel } from "@/lib/betaLabels";
import { FONT_BODY, FONT_BOLD, FONT_HEADING, FONT_MEDIUM } from "@/lib/fonts";
import { canPromptInstall, installPlatform, isInstalled, isIosSafari, onInstallAvailabilityChange, promptInstall } from "@/lib/pwa";

const SNOOZE_KEY = "moonii:install-dismissed-at";
const SNOOZE_MS = 14 * 24 * 60 * 60 * 1000;

/** True while a "Not now" from the last 14 days is in force. */
export function installSnoozed(now = Date.now()): boolean {
  try {
    const at = Number(globalThis.localStorage?.getItem(SNOOZE_KEY));
    return Number.isFinite(at) && at > 0 && now - at < SNOOZE_MS;
  } catch {
    return false;
  }
}

function snooze() {
  try { globalThis.localStorage?.setItem(SNOOZE_KEY, String(Date.now())); } catch { /* private mode: hide for this visit only */ }
}

/**
 * Install steps (beta v1). Shown in a phone browser (not from the home-screen
 * icon), only once she is set up and using the app (`enabled`), never on the
 * landing, sign-in or sign-up screens. It is a card at the bottom of the
 * screen, not a blocking pop-up. "Not now" hides it for 14 days.
 */
export default function InstallPrompt({ language, enabled = true }: { language: string; enabled?: boolean }) {
  const platform = installPlatform();
  const [visible, setVisible] = useState(false);
  const [canPrompt, setCanPrompt] = useState(canPromptInstall());
  const [showSteps, setShowSteps] = useState(false);

  useEffect(() => {
    if (Platform.OS !== "web" || !enabled) { setVisible(false); return; }
    if (platform === "other" || isInstalled() || installSnoozed()) return;
    const timer = setTimeout(() => setVisible(true), 1500);
    const off = onInstallAvailabilityChange(() => {
      setCanPrompt(canPromptInstall());
      if (isInstalled()) setVisible(false);
    });
    return () => { clearTimeout(timer); off?.(); };
  }, [enabled]);

  const dismiss = () => { snooze(); setVisible(false); };

  if (!visible) return null;
  const steps: BetaLabel[] = platform === "ios"
    ? ["installIosStep1", "installIosStep2", "installIosStep3"]
    : ["installAndroidStep1", "installAndroidStep2", "installAndroidStep3"];

  return (
    <View pointerEvents="box-none" style={styles.backdrop}>
        <View testID="install-prompt" style={styles.sheet}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.headRow}>
              <Image source={{ uri: "/icons/icon-192.png" }} style={styles.icon} />
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{beta(language, "installTitle")}</Text>
                <Text style={styles.body}>{beta(language, "installBody")}</Text>
              </View>
            </View>
            {platform === "ios" && !isIosSafari() ? <Text testID="install-not-safari" style={[styles.body, styles.warn]}>{beta(language, "installIosNotSafari")}</Text> : null}
            {showSteps ? (
              <>
                {steps.map((key, i) => (
                  <View key={key} style={styles.step}>
                    <View style={styles.num}><Text style={styles.numText}>{i + 1}</Text></View>
                    <Text style={styles.stepText}>{beta(language, key)}</Text>
                  </View>
                ))}
                <Text style={[styles.body, { marginTop: 10 }]}>{beta(language, "installAfter")}</Text>
              </>
            ) : null}
            <View style={styles.buttons}>
              {platform === "android" && canPrompt ? (
                <Pressable testID="install-android-button" accessibilityRole="button" onPress={async () => { if (await promptInstall()) setVisible(false); }} style={styles.primary}>
                  <Text style={styles.primaryText}>{beta(language, "installAndroidButton")}</Text>
                </Pressable>
              ) : !showSteps ? (
                <Pressable testID="install-show-how" accessibilityRole="button" onPress={() => setShowSteps(true)} style={styles.primary}>
                  <Text style={styles.primaryText}>{beta(language, "installShowHow")}</Text>
                </Pressable>
              ) : null}
              <Pressable testID="install-not-now" accessibilityRole="button" onPress={dismiss} style={styles.secondary}>
                <Text style={styles.secondaryText}>{beta(language, "notNow")}</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Not a pop-up: a card pinned to the bottom of the screen. The app behind
  // stays usable; only the card itself takes taps.
  backdrop: { position: "absolute", left: 0, right: 0, bottom: 74, zIndex: 50, alignItems: "center", paddingHorizontal: 10, paddingBottom: 10 },
  sheet: { width: "100%", maxWidth: 480, backgroundColor: BRAND.cream, borderRadius: 24, padding: 20, paddingBottom: 18, maxHeight: 420, shadowColor: "#20141C", shadowOpacity: 0.18, shadowRadius: 24, shadowOffset: { width: 0, height: -4 }, elevation: 12 },
  headRow: { flexDirection: "row", gap: 14, alignItems: "center" },
  icon: { width: 52, height: 52, borderRadius: 14 },
  title: { fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 22, lineHeight: 27, color: BASE_THEME.dark },
  body: { fontFamily: FONT_BODY, fontSize: 13, lineHeight: 19, color: BASE_THEME.dark, marginTop: 4 },
  warn: { backgroundColor: BRAND.blush, borderRadius: 12, padding: 12, marginTop: 10 },
  step: { flexDirection: "row", gap: 12, alignItems: "flex-start", marginTop: 12 },
  num: { width: 26, height: 26, borderRadius: 13, backgroundColor: BASE_THEME.ink, alignItems: "center", justifyContent: "center" },
  numText: { fontFamily: FONT_BOLD, color: "#fff", fontSize: 12 },
  stepText: { flex: 1, fontFamily: FONT_MEDIUM, fontSize: 13, lineHeight: 19, color: BASE_THEME.dark },
  buttons: { flexDirection: "row", gap: 10, marginTop: 14 },
  primary: { flex: 1, backgroundColor: BASE_THEME.ink, borderRadius: 30, paddingVertical: 12, alignItems: "center" },
  primaryText: { fontFamily: FONT_BOLD, color: "#fff", fontSize: 14 },
  secondary: { flex: 1, borderRadius: 30, paddingVertical: 12, alignItems: "center", borderWidth: 1, borderColor: BASE_THEME.soft },
  secondaryText: { fontFamily: FONT_MEDIUM, fontSize: 14, color: BASE_THEME.ink },
});
