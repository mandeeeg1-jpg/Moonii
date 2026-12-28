import React from "react";
import Svg, { Circle } from "react-native-svg";
import { View } from "react-native";

/**
 * The moonii mark: three interlocking outline circles (Movement, Mind,
 * Nourishment). Geometry and outline weight copied exactly from the approved
 * design (moonii-v6 HTML, top bar): viewBox 84 × 84, circles at (42, 27),
 * (29, 51) and (55, 51), radius 16, stroke 5, no fill. The colour is the
 * caller's (the app uses the phase's dark colour, as the design does).
 */
export const MARK = { viewBox: 84, r: 16, stroke: 5, circles: [[42, 27], [29, 51], [55, 51]] as const };

export default function BrandMark({ size, color }: { size: number; color: string }) {
  return (
    <View pointerEvents="none" style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox={`0 0 ${MARK.viewBox} ${MARK.viewBox}`}>
        {MARK.circles.map(([cx, cy]) => (
          <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={MARK.r} fill="none" stroke={color} strokeWidth={MARK.stroke} />
        ))}
      </Svg>
    </View>
  );
}
