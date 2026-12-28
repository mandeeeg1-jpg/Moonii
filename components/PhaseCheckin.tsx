import React, { useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import PillarIcon from "@/components/PillarIcon";
import { PHASE_THEME, GLASS_SURFACE } from "@/lib/phaseTheme";
import { TIP_LIBRARY, type Pillar } from "@/data/tipLibrary";
import { getLocalizedTip, useTipLocale } from "@/lib/tipLocales";
import { translate, isRTL } from "@/lib/i18n";
import { beta } from "@/lib/betaLabels";
import { FONT_BODY, FONT_BOLD, FONT_HEADING, FONT_MEDIUM } from "@/lib/fonts";
import { PILLARS } from "@/lib/betaExtras";
import type { DueCheckin } from "@/lib/cycleHistory";

const PILLAR_KEYS: Record<Pillar, string> = { Nourishment: "nourishment", Movement: "movement", Mind: "mind" };

/**
 * End-of-phase check-in (beta v1, Home). Three tips, one per pillar, each
 * with its own Helped button. Save stores the tips marked Helped; "None this
 * time" records that none helped, so "nothing helped" is different from
 * "did not answer" (no record at all).
 */
export default function PhaseCheckin({ due, today, language, onAnswer }: {
  due: DueCheckin;
  today: string;
  language: string;
  onAnswer: (helped: string[], none: boolean) => Promise<void>;
}) {
  useTipLocale(language);
  const phase = due.instance.phase;
  const theme = PHASE_THEME[phase];
  const rtl = isRTL(language);
  const [helped, setHelped] = useState<string[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const tips = PILLARS.flatMap((pillar) => {
    const id = due.tipIds[pillar];
    const tip = id ? TIP_LIBRARY.find((t) => t.id === id) : undefined;
    return tip ? [tip] : [];
  });
  const phaseName = translate(language, phase).toLowerCase();
  const title = beta(language, due.instance.lastDay === today ? "checkinEnding" : "checkinEnded", { phase: phaseName });
  const answer = async (none: boolean) => {
    if (saving) return;
    setSaving(true);
    try { await onAnswer(none ? [] : helped, none); } finally { setSaving(false); }
  };

  return (
    <View testID="phase-checkin" style={[styles.card, { backgroundColor: theme.card, shadowColor: theme.accent, borderColor: theme.soft }]}>
      <Text style={[styles.title, { color: theme.dark }, rtl && styles.rtl]}>{title}</Text>
      {tips.map((tip) => {
        const localized = getLocalizedTip(language, tip.id);
        const isOpen = open === tip.id;
        const isHelped = helped.includes(tip.id);
        return (
          <View key={tip.id} style={[styles.tip, { borderTopColor: theme.pill }]}>
            <Pressable testID={`checkin-open-${tip.pillar.toLowerCase()}`} accessibilityRole="button" accessibilityState={{ expanded: isOpen }} onPress={() => setOpen(isOpen ? null : tip.id)} style={[styles.row, rtl && styles.rowRtl]}>
              <View style={[styles.icon, { backgroundColor: theme.soft }]}><PillarIcon pillar={tip.pillar} size={30} color={theme.ink} /></View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.pillar, { color: theme.ink }, rtl && styles.rtl]}>{translate(language, PILLAR_KEYS[tip.pillar])}</Text>
                <Text style={[styles.nudge, { color: theme.dark }, rtl && styles.rtl]}>{localized?.nudge ?? tip.nudge}</Text>
              </View>
              <Feather name={isOpen ? "chevron-down" : rtl ? "chevron-left" : "chevron-right"} size={18} color={theme.ink} />
            </Pressable>
            {isOpen ? <Text style={[styles.explanation, { color: theme.dark }, rtl && styles.rtl]}>{localized?.explanation ?? tip.explanation}</Text> : null}
            <Pressable
              testID={`checkin-helped-${tip.pillar.toLowerCase()}`}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: isHelped }}
              onPress={() => setHelped((h) => (h.includes(tip.id) ? h.filter((x) => x !== tip.id) : [...h, tip.id]))}
              style={[styles.helped, { borderColor: theme.ink, backgroundColor: isHelped ? theme.ink : "transparent" }, rtl ? { alignSelf: "flex-start" } : null]}
            >
              <Feather name={isHelped ? "check" : "heart"} size={13} color={isHelped ? "#fff" : theme.ink} />
              <Text style={[styles.helpedText, { color: isHelped ? "#fff" : theme.ink }]}>{beta(language, "helped")}</Text>
            </Pressable>
          </View>
        );
      })}
      <View style={[styles.actions, rtl && styles.rowRtl]}>
        <Pressable testID="checkin-none" accessibilityRole="button" disabled={saving} onPress={() => answer(true)} style={[styles.secondary, { borderColor: theme.soft }]}>
          <Text style={[styles.secondaryText, { color: theme.ink }]}>{beta(language, "noneThisTime")}</Text>
        </Pressable>
        <Pressable testID="checkin-save" accessibilityRole="button" disabled={saving || helped.length === 0} onPress={() => answer(false)} style={[styles.primary, { backgroundColor: theme.ink, opacity: saving || helped.length === 0 ? 0.45 : 1 }]}>
          <Text style={styles.primaryText}>{beta(language, "save")}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...GLASS_SURFACE, borderWidth: 1, borderRadius: 22, padding: 18, marginBottom: 18, shadowOpacity: 0.2, shadowRadius: 20, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  title: { fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 22, lineHeight: 27, marginBottom: 6 },
  tip: { borderTopWidth: 1, paddingTop: 12, marginTop: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  rowRtl: { flexDirection: "row-reverse" },
  rtl: { textAlign: "right", writingDirection: "rtl" },
  icon: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  pillar: { fontFamily: FONT_BOLD, fontSize: 12, marginBottom: 2 },
  nudge: { fontFamily: FONT_MEDIUM, fontSize: 13, lineHeight: 19 },
  explanation: { fontFamily: FONT_BODY, fontSize: 13, lineHeight: 21, marginTop: 10 },
  helped: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-end", borderWidth: 1, borderRadius: 50, paddingHorizontal: 12, paddingVertical: 6, marginTop: 10, minHeight: 32 },
  helpedText: { fontFamily: FONT_MEDIUM, fontSize: 12 },
  actions: { flexDirection: "row", gap: 10, marginTop: 16 },
  secondary: { flex: 1, borderWidth: 1, borderRadius: 14, paddingVertical: 12, alignItems: "center" },
  secondaryText: { fontFamily: FONT_MEDIUM, fontSize: 13 },
  primary: { flex: 1, borderRadius: 14, paddingVertical: 12, alignItems: "center" },
  primaryText: { fontFamily: FONT_BOLD, fontSize: 13, color: "#fff" },
});
