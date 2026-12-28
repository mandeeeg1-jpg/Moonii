import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { router, usePathname } from "expo-router";
import { BASE_THEME } from "@/lib/phaseTheme";
import { FONT_BODY, FONT_BOLD } from "@/lib/fonts";
import type { ConsentTicks } from "@/lib/consent";
import {
  CONSENT_AGREEMENT_LINK, CONSENT_HEALTH, CONSENT_OVER18, CONSENT_POLICY_AFTER,
  CONSENT_POLICY_BEFORE, CONSENT_POLICY_LINK, CONSENT_POLICY_MIDDLE,
} from "@/lib/legal";

/** The three separate, unticked, required boxes (English, as written in the policy doc). */
export default function ConsentBoxes({ ticks, onChange, showError }: { ticks: ConsentTicks; onChange: (t: ConsentTicks) => void; showError?: boolean }) {
  const from = usePathname();
  const open = (pathname: "/privacy" | "/tester-agreement") => router.push({ pathname, params: { from } });
  const box = (key: keyof ConsentTicks, label: React.ReactNode) => {
    const on = ticks[key];
    const missing = showError && !on;
    return (
      <Pressable
        key={key}
        testID={`consent-${key}`}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: on }}
        aria-checked={on}
        onPress={() => onChange({ ...ticks, [key]: !on })}
        style={styles.row}
      >
        <View style={[styles.box, on && styles.boxOn, missing && styles.boxMissing]}>{on ? <Feather name="check" size={15} color="#fff" /> : null}</View>
        <Text style={styles.label}>{label}</Text>
      </Pressable>
    );
  };
  return (
    <View style={styles.wrap} testID="consent-boxes">
      {box("over18", CONSENT_OVER18)}
      {box("healthData", CONSENT_HEALTH)}
      {box("policyAndAgreement", (
        <>
          {CONSENT_POLICY_BEFORE}
          <Text testID="consent-open-privacy" accessibilityRole="link" style={styles.link} onPress={() => open("/privacy")}>{CONSENT_POLICY_LINK}</Text>
          {CONSENT_POLICY_MIDDLE}
          <Text testID="consent-open-agreement" accessibilityRole="link" style={styles.link} onPress={() => open("/tester-agreement")}>{CONSENT_AGREEMENT_LINK}</Text>
          {CONSENT_POLICY_AFTER}
        </>
      ))}
      {showError ? <Text accessibilityRole="alert" style={styles.error}>Please tick all three boxes to continue.</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12, marginTop: 6, marginBottom: 6 },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: BASE_THEME.muted, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", marginTop: 1 },
  boxOn: { backgroundColor: BASE_THEME.dark, borderColor: BASE_THEME.dark },
  boxMissing: { borderColor: "#B42318" },
  label: { flex: 1, fontFamily: FONT_BODY, fontSize: 13, lineHeight: 20, color: BASE_THEME.dark },
  link: { fontFamily: FONT_BOLD, textDecorationLine: "underline", color: BASE_THEME.dark },
  error: { fontFamily: FONT_BODY, fontSize: 12, color: "#B42318" },
});
