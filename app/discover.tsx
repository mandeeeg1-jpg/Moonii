import { BASE_THEME } from "@/lib/phaseTheme";
import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import OnboardingSite from "@/components/OnboardingSite";
import { useCycle } from "@/context/CycleContext";
import { LANGUAGES } from "@/lib/i18n";

// Public onboarding site (landing) for signed-out visitors.
// Safety contract — nothing existing changes:
//  • Onboarded users are redirected Home, exactly like /welcome.
//  • Signed-in users who have not onboarded keep their existing flow:
//    root sends them to /onboarding, never here (see app/index.tsx).
//  • Every CTA leads into the existing /onboarding route, which itself
//    decides between AuthLanding (signed out) and the questionnaire
//    (signed in / local-only) exactly as before. No auth bypass.

const SUPPORTED = new Set<string>(LANGUAGES.map((item) => item.code));
const LANDING_LANGUAGE_KEY = "moonii:landing-language";

function supported(code: unknown): string | null {
  const value = typeof code === "string" ? code.toLowerCase().split("-")[0] : "";
  return SUPPORTED.has(value) ? value : null;
}

function savedLandingLanguage(): string | null {
  try { return supported(globalThis.localStorage?.getItem(LANDING_LANGUAGE_KEY)); } catch { return null; }
}

function saveLandingLanguage(code: string) {
  try { globalThis.localStorage?.setItem(LANDING_LANGUAGE_KEY, code); } catch { /* private mode */ }
}

/**
 * Landing language, in this order: ?lang= in the link, then the language she
 * chose before (on this page or in her settings), then English. The browser's
 * language is never used, so everyone starts in English unless they choose.
 */
export function landingLanguage(param: unknown, saved: string | null, settingsLanguage: string | undefined): string {
  return supported(Array.isArray(param) ? param[0] : param) ?? saved ?? supported(settingsLanguage) ?? "en";
}

export default function DiscoverScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ lang?: string }>();
  const { ready, hasOnboarded, settings, updateSettings } = useCycle();
  // Landing-local language: updateSettings() intentionally throws for a
  // signed-out visitor when Supabase is configured (never write settings
  // without an identity), so the choice is also kept on this device.
  const [language, setLanguage] = useState(() => landingLanguage(params.lang, savedLandingLanguage(), "en"));
  const userPicked = useRef(false);

  useEffect(() => {
    if (!ready || userPicked.current) return;
    setLanguage(landingLanguage(params.lang, savedLandingLanguage(), settings.language));
  }, [ready, settings.language, params.lang]);

  if (!ready) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={BASE_THEME.accent} size="large" />
      </View>
    );
  }
  if (hasOnboarded) return <Redirect href="/" />;

  return (
    <OnboardingSite
      language={language}
      onLanguageChange={(next) => {
        userPicked.current = true;
        setLanguage(next);
        saveLandingLanguage(next);
        void updateSettings({ language: next }).catch(() => {});
      }}
      onBegin={() => router.push({pathname:"/onboarding",params:{lang:language}})}
      onSignIn={() => router.push({pathname:"/onboarding",params:{lang:language,mode:"login"}})}
    />
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: BASE_THEME.bg,
    alignItems: "center",
    justifyContent: "center",
  },
});
