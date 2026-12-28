import React from "react";
import { Image } from "react-native";
import type { Pillar } from "@/data/tipLibrary";

// The three original moonii pillar drawings (Pillar Icons V4): Mind — head
// with a lotus, Movement — dancer, Nourishment — two leaves. Transparent line
// art, tinted to the phase colour where it is used.
const PILLAR_ART: Record<Pillar, number> = {
  Mind: require("../assets/icons/pillars/mind.png"),
  Movement: require("../assets/icons/pillars/movement.png"),
  Nourishment: require("../assets/icons/pillars/nourishment.png"),
};

export default function PillarIcon({ pillar, size = 32, color }: { pillar: Pillar; size?: number; color: string }) {
  return (
    <Image
      source={PILLAR_ART[pillar]}
      style={{ width: size, height: size, tintColor: color }}
      resizeMode="contain"
      accessibilityIgnoresInvertColors
    />
  );
}
