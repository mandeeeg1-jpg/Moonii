// Moonii visual tokens. Source of truth: docs/MANDEEP_DESIGN_SPEC.md (Design Ethos).
import { Platform } from "react-native";
import type { CalendarPhase } from "./cycleCalendar";
// Web uses real backdrop blur. React Native keeps the same frosted-glass
// language with translucent phase-tinted fills, a bright edge and native
// elevation/shadow; this avoids introducing an extra native module solely
// for a decorative effect.
export const GLASS_SURFACE = Platform.OS === "web"
  ? ({ backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)" } as any)
  : ({
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.9)",
      elevation: 3,
    } as any);
export const GLASS_NAV = Platform.OS === "web"
  ? ({ backdropFilter: "blur(28px)", WebkitBackdropFilter: "blur(28px)" } as any)
  : ({
      backgroundColor: "rgba(255,255,255,0.9)",
      borderTopColor: "rgba(255,255,255,0.95)",
      elevation: 12,
    } as any);

// ─── Brand palette — moonii brand deck, Version 1, December 2026 (pages 22–23) ──
// "These replace the older palette in the first brief." The BRAND keys keep
// their old names so the code does not change; the values are the deck's.
// Every other value below is derived from these by a fixed formula
// (scripts/derive-theme.py documents it), never picked by eye:
//   soft = the deck's pale phase colour   bg = 7% phase colour over Cream
//   pill = 14%   ink = phase colour darkened toward Ink until text contrast is
//   >= 4.6:1 on the soft tint and on white (WCAG AA for normal text).
// Phase colours are decorative (arcs, dots, chips, fills); words are Ink on
// light colours and never white on a pastel (deck page 23).
export const BRAND = {
  rose: "#DBA9B7",       // Rest — menstrual (pink)
  terracotta: "#DFB48F", // Rise — follicular (peach)
  sage: "#B6C8A2",       // Shine — ovulatory (green)
  lavender: "#C1ADD6",   // Soften — luteal (lilac)
  deepPlum: "#20141C",   // Ink
  plum: "#20141C",       // Ink
  blush: "#F5E3E8",      // pale pink
  cream: "#FBF3E3",      // Cream
  offWhite: "#FFFDF8",
  leaf: "#E6ECD9",
  sunny: "#E2C36A",
  lemon: "#F1E27C",
} as const;

export const BASE_THEME = {
  bg: BRAND.cream,
  accent: BRAND.rose,
  soft: BRAND.blush,
  dark: BRAND.deepPlum,
  // Ink lifted 25% toward Cream: 7.5:1 on Cream, used for secondary text.
  muted: "#574C4E",
  ink: "#7D5E69",
  card: "rgba(255,253,248,0.88)",
  glow: "rgba(219,169,183,0.20)",
  pill: "#F7E9DD",
  border: "rgba(255,255,255,0.9)",
} as const;

type PhaseTokens = {bg:string;accent:string;soft:string;muted:string;ink:string;dark:string;glow:string;pill:string;card:string};

export const PHASE_THEME: Record<CalendarPhase, PhaseTokens> = {
  menstrual: { bg:"#F9EEE0", accent:BRAND.rose, soft:"#F5E3E8", muted:"#7D5E69", ink:"#7D5E69", dark:BRAND.deepPlum, glow:"rgba(219,169,183,0.24)", pill:"#F7E9DD", card:"rgba(255,253,248,0.88)" },
  follicular: { bg:"#F9EFDD", accent:BRAND.terracotta, soft:"#F7E7D9", muted:"#7E6254", ink:"#7E6254", dark:BRAND.deepPlum, glow:"rgba(223,180,143,0.24)", pill:"#F7EAD7", card:"rgba(255,253,248,0.88)" },
  ovulatory: { bg:"#F6F0DE", accent:BRAND.sage, soft:"#E5EBDA", muted:"#66695B", ink:"#66695B", dark:BRAND.deepPlum, glow:"rgba(182,200,162,0.24)", pill:"#F1EDDA", card:"rgba(255,253,248,0.88)" },
  luteal: { bg:"#F7EEE2", accent:BRAND.lavender, soft:"#EAE1F2", muted:"#6F5F77", ink:"#6F5F77", dark:BRAND.deepPlum, glow:"rgba(193,173,214,0.24)", pill:"#F3E9E1", card:"rgba(255,253,248,0.88)" },
};
