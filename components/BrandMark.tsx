import React from "react";
import { Image, View } from "react-native";

/**
 * The moonii logo: peach, green and lilac circles that overlap, with dark
 * outlines. This is the approved file from the moonii brand deck (Version 1,
 * December 2026, "Three circles, one moonii"), used as it is: never redrawn,
 * recoloured, stretched or faded. On a dark or strong colour it sits on a
 * cream circle, as the deck asks.
 */
export const LOGO = require("../assets/brand/moonii-logo.png"); // 800 × 760
const RATIO = 760 / 800;
const CREAM = "#FBF3E3"; // brand deck "Cream"

export default function BrandMark({ size, onColour = false }: { size: number; color?: string; onColour?: boolean }) {
  const img = <Image source={LOGO} style={{ width: size, height: size * RATIO }} resizeMode="contain" accessibilityIgnoresInvertColors />;
  if (!onColour) return <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{img}</View>;
  const disc = size * 1.45;
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={{ width: disc, height: disc, borderRadius: disc / 2, backgroundColor: CREAM, alignItems: "center", justifyContent: "center" }}>
      {img}
    </View>
  );
}
