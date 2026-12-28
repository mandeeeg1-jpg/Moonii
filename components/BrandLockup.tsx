import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { FONT_BRAND } from "@/lib/fonts";
import { useCycle } from "@/context/CycleContext";
import { BRAND, PHASE_THEME } from "@/lib/phaseTheme";
import BrandMark from "@/components/BrandMark";

/** Moonii signature: lowercase Cormorant Garamond Italic wordmark + the approved three-circle mark (BrandMark). */
export default function BrandLockup({ large = false }: { large?: boolean }) {
  const { currentPhase } = useCycle();
  const brandColor = PHASE_THEME[currentPhase].dark;
  return (
    <View style={[styles.lockup, large && styles.lockupLarge]} accessibilityLabel="moonii">
      <BrandMark size={large ? 40 : 30} color={brandColor} />
      <Text style={[styles.wordmark, large && styles.wordmarkLarge, { color: brandColor }]}>moonii</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  lockup: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 10, marginBottom: 4 },
  lockupLarge: { gap: 10 },
  wordmark: { color: BRAND.deepPlum, fontFamily: FONT_BRAND, fontSize: 30, lineHeight: 32, letterSpacing: 0.5 },
  wordmarkLarge: { fontSize: 42, lineHeight: 46, letterSpacing: 0.5 },
});
