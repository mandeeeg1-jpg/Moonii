import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import BrandLockup from "@/components/BrandLockup";
import ConsentBoxes from "@/components/ConsentBoxes";
import { useCycle } from "@/context/CycleContext";
import { BASE_THEME } from "@/lib/phaseTheme";
import { FONT_BODY, FONT_BOLD, FONT_HEADING } from "@/lib/fonts";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { NO_TICKS, allTicked, clearPending, hasCurrentConsent, isValidRecord, readPending, recordFor, type ConsentTicks } from "@/lib/consent";
import type { ConsentRecord } from "@/lib/betaExtras";

const OPEN_WITHOUT_CONSENT = ["/privacy", "/tester-agreement", "/auth-callback"];

/**
 * Makes sure every signed-in account has accepted the current consent.
 * - Ticked at sign-up on this phone, or saved with an email sign-up: saved to
 *   the account quietly (date, time, version).
 * - Otherwise (e.g. first sign-in with Google from the Sign in tab, or a new
 *   policy version): the three boxes are shown before anything else.
 */
export default function ConsentGate() {
  const { ready, currentUserId, extras, updateExtras, signOut } = useCycle();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const [checked, setChecked] = useState<string | null>(null);
  const [ticks, setTicks] = useState<ConsentTicks>(NO_TICKS);
  const [error, setError] = useState(false);
  const needed = ready && !!currentUserId && !hasCurrentConsent(extras);

  useEffect(() => {
    if (!needed || checked === currentUserId) return;
    let active = true;
    (async () => {
      let record: ConsentRecord | null = await readPending();
      if (!record && isSupabaseConfigured && supabase) {
        const { data } = await supabase.auth.getUser();
        const meta = data.user?.id === currentUserId ? data.user?.user_metadata?.moonii_consent : null;
        if (isValidRecord(meta)) record = meta;
      }
      if (!active) return;
      if (record) {
        const saved = record;
        await updateExtras((e) => ({ ...e, consent: [...e.consent, saved] }));
        await clearPending();
      }
      if (active) setChecked(currentUserId);
    })();
    return () => { active = false; };
  }, [needed, currentUserId, checked]);

  if (!needed || checked !== currentUserId || OPEN_WITHOUT_CONSENT.includes(pathname)) return null;

  const accept = async () => {
    const record = recordFor(ticks);
    if (!record) { setError(true); return; }
    await updateExtras((e) => ({ ...e, consent: [...e.consent, record] }));
  };

  return (
    <View style={StyleSheet.absoluteFill} testID="consent-gate">
      <ScrollView style={{ flex: 1, backgroundColor: "#fdf0f5" }} contentContainerStyle={{ paddingTop: insets.top + 32, paddingHorizontal: 24, paddingBottom: 48, maxWidth: 560, width: "100%", alignSelf: "center" }}>
        <BrandLockup large />
        <Text style={styles.title}>Before you start</Text>
        <Text style={styles.body}>moonii is in beta. Please read and tick all three boxes to continue.</Text>
        <ConsentBoxes ticks={ticks} onChange={(t) => { setTicks(t); if (allTicked(t)) setError(false); }} showError={error} />
        <Pressable testID="consent-continue" accessibilityRole="button" onPress={() => void accept()} style={styles.button}><Text style={styles.buttonText}>Continue</Text></Pressable>
        <Pressable testID="consent-sign-out" accessibilityRole="button" onPress={() => void signOut()} style={styles.secondary}><Text style={styles.secondaryText}>Sign out</Text></Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 34, color: BASE_THEME.dark, marginTop: 28, marginBottom: 6 },
  body: { fontFamily: FONT_BODY, fontSize: 14, lineHeight: 22, color: BASE_THEME.muted, marginBottom: 16 },
  button: { minHeight: 54, borderRadius: 30, backgroundColor: BASE_THEME.ink, alignItems: "center", justifyContent: "center", marginTop: 22 },
  buttonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "600" },
  secondary: { paddingVertical: 16, alignItems: "center" },
  secondaryText: { fontFamily: FONT_BODY, fontSize: 14, color: BASE_THEME.muted },
});
