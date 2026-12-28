import React, { useEffect, useState } from "react";
import { ScrollView, View, Text, Switch, Pressable, TextInput, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect, useRouter } from "expo-router";
import LoadingState from "@/components/LoadingState";
import BrandLockup from "@/components/BrandLockup";
import PillarIcon from "@/components/PillarIcon";
import { useCycle } from "@/context/CycleContext";
import { BASE_THEME, GLASS_SURFACE, PHASE_THEME } from "@/lib/phaseTheme";
import { beta, type BetaLabel } from "@/lib/betaLabels";
import { translate, isRTL } from "@/lib/i18n";
import { FONT_BODY, FONT_BOLD, FONT_HEADING, FONT_MEDIUM } from "@/lib/fonts";
import { useIsDesktop, desktopContentStyle, DESKTOP_READING_WIDTH } from "@/lib/layout";
import { defaultNotificationPrefs, PILLARS, type NotificationPrefs, type PillarReminder } from "@/lib/betaExtras";
import { disablePush, enablePush, preflightStatus, sendTestReminder, type PushStatus } from "@/lib/notifications";
import type { Pillar } from "@/data/tipLibrary";

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const PRESETS = { morning: "08:00", evening: "19:00" } as const;
const PILLAR_KEYS: Record<Pillar, string> = { Nourishment: "nourishment", Movement: "movement", Mind: "mind" };

/**
 * Notification settings (beta v1). Opened from the bell on Home.
 * Off by default; moonii explains first, then the phone asks for permission.
 */
export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const isDesktop = useIsDesktop();
  const router = useRouter();
  const { ready, hasOnboarded, settings, currentPhase, currentUserId, extras, updateExtras } = useCycle();
  const [asking, setAsking] = useState(false);
  const [status, setStatus] = useState<PushStatus>("off");
  const [testNote, setTestNote] = useState<"" | "notifTestSent" | "notifTestFailed">("");
  useEffect(() => { setStatus(preflightStatus()); }, []);

  if (!ready) return <LoadingState language={settings?.language} />;
  if (!hasOnboarded) return <Redirect href="/onboarding" />;
  const lang = settings.language;
  const rtl = isRTL(lang);
  const theme = PHASE_THEME[currentPhase];
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const prefs: NotificationPrefs = extras.notifications ?? defaultNotificationPrefs(tz);
  const save = (patch: Partial<NotificationPrefs>) =>
    updateExtras((e) => ({ ...e, notifications: { ...(e.notifications ?? defaultNotificationPrefs(tz)), ...patch, timezone: tz, updatedAt: new Date().toISOString() } }));
  const setPillar = (pillar: Pillar, patch: Partial<PillarReminder>) => save({ pillars: { ...prefs.pillars, [pillar]: { ...prefs.pillars[pillar], ...patch } } });
  const muted = prefs.mutedUntil && prefs.mutedUntil > new Date().toISOString() ? prefs.mutedUntil : null;
  const blocked = status === "needs-install" || status === "denied" || status === "unsupported";

  const turnOn = async () => {
    setAsking(false);
    const result = await enablePush(currentUserId).catch(() => "unsupported" as PushStatus);
    setStatus(result);
    if (result === "on" || result === "not-configured") await save({ enabled: true });
  };
  const turnOff = async () => {
    await disablePush().catch(() => {});
    await save({ enabled: false });
    setStatus(preflightStatus());
  };

  const notice: BetaLabel | null = status === "needs-install" ? "notifNeedsInstall" : status === "denied" ? "notifDenied" : status === "unsupported" ? "notifUnsupported" : status === "not-configured" ? "notifNotConfigured" : null;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={[{ paddingTop: insets.top + 24, paddingHorizontal: 22, paddingBottom: 48 }, desktopContentStyle(isDesktop, DESKTOP_READING_WIDTH)]}>
      <View style={[styles.top, rtl && styles.rowRtl]}>
        <BrandLockup />
        <Pressable accessibilityRole="button" accessibilityLabel={beta(lang, "close")} onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} style={[styles.close, { backgroundColor: theme.soft }]} testID="notif-close"><Feather name="x" size={18} color={theme.ink} /></Pressable>
      </View>
      <Text style={[styles.heading, rtl && styles.rtl]}>{beta(lang, "notifTitle")}</Text>
      <Text style={[styles.body, { marginBottom: 16 }, rtl && styles.rtl]}>{beta(lang, "notifIntro")}</Text>

      <View style={[styles.card, { backgroundColor: theme.card }]} testID="notif-master">
        <Row label={beta(lang, "notifMaster")} rtl={rtl}>
          <BrandSwitch testID="notif-master-switch" value={prefs.enabled} disabled={blocked && !prefs.enabled} onValueChange={(v) => (v ? setAsking(true) : void turnOff())} on={theme.ink} />
        </Row>
        {asking ? (
          <View style={[styles.ask, { backgroundColor: theme.pill }]} testID="notif-ask">
            <Text style={[styles.askTitle, rtl && styles.rtl]}>{beta(lang, "notifAskTitle")}</Text>
            <Text style={[styles.body, rtl && styles.rtl]}>{beta(lang, "notifAskBody")}</Text>
            <View style={[styles.askRow, rtl && styles.rowRtl]}>
              <Pressable onPress={() => setAsking(false)} style={[styles.secondary, { borderColor: theme.soft }]}><Text style={[styles.secondaryText, { color: theme.ink }]}>{beta(lang, "notNow")}</Text></Pressable>
              <Pressable testID="notif-ask-yes" onPress={() => void turnOn()} style={[styles.primary, { backgroundColor: theme.ink }]}><Text style={styles.primaryText}>{beta(lang, "notifAskYes")}</Text></Pressable>
            </View>
          </View>
        ) : null}
        {prefs.enabled && status !== "needs-install" && status !== "denied" && status !== "unsupported" ? (
          <Pressable testID="notif-test" accessibilityRole="button" onPress={async () => { try { const n = await sendTestReminder(); setTestNote(n > 0 ? "notifTestSent" : "notifTestFailed"); } catch { setTestNote("notifTestFailed"); } }} style={[styles.secondary, { borderColor: theme.soft, marginTop: 14, flex: 0 }]}>
            <Text style={[styles.secondaryText, { color: theme.ink }]}>{beta(lang, "notifTest")}</Text>
          </Pressable>
        ) : null}
        {testNote ? <Text testID="notif-test-note" style={[styles.hint, { marginTop: 8 }, rtl && styles.rtl]}>{beta(lang, testNote)}</Text> : null}
        {notice ? <Text testID="notif-notice" style={[styles.notice, { backgroundColor: theme.pill }, rtl && styles.rtl]}>{beta(lang, notice)}</Text> : null}
      </View>

      <View style={{ opacity: prefs.enabled ? 1 : 0.45 }} pointerEvents={prefs.enabled ? "auto" : "none"} testID="notif-options">
        {/* Log reminder */}
        <View style={[styles.card, { backgroundColor: theme.card }]}>
          <Row label={beta(lang, "notifLog")} body={beta(lang, "notifLogBody")} rtl={rtl}>
            <BrandSwitch testID="notif-log-switch" value={prefs.logReminder.enabled} onValueChange={(v) => save({ logReminder: { ...prefs.logReminder, enabled: v } })} on={theme.ink} />
          </Row>
          <TimeChoice lang={lang} rtl={rtl} theme={theme} value={prefs.logReminder.time} onChange={(time) => save({ logReminder: { ...prefs.logReminder, time } })} testID="notif-log-time" />
          <Text style={[styles.hint, rtl && styles.rtl]}>{beta(lang, "timeHint")}</Text>
        </View>

        {/* Helped tips + phase heads-up */}
        <View style={[styles.card, { backgroundColor: theme.card }]}>
          <Row label={beta(lang, "notifHelped")} body={beta(lang, "notifHelpedBody")} rtl={rtl}>
            <BrandSwitch testID="notif-helped-switch" value={prefs.helpedTips.enabled} onValueChange={(v) => save({ helpedTips: { enabled: v } })} on={theme.ink} />
          </Row>
          <View style={[styles.divider, { backgroundColor: theme.pill }]} />
          <Row label={beta(lang, "notifHeadsUp")} body={beta(lang, "notifHeadsUpBody")} rtl={rtl}>
            <BrandSwitch testID="notif-headsup-switch" value={prefs.phaseHeadsUp.enabled} onValueChange={(v) => save({ phaseHeadsUp: { ...prefs.phaseHeadsUp, enabled: v } })} on={theme.ink} />
          </Row>
        </View>

        {/* Per pillar */}
        <Text style={[styles.section, rtl && styles.rtl]}>{beta(lang, "notifPillars")}</Text>
        <Text style={[styles.body, { marginBottom: 10 }, rtl && styles.rtl]}>{beta(lang, "notifPillarsBody")}</Text>
        {PILLARS.map((pillar) => {
          const p = prefs.pillars[pillar];
          return (
            <View key={pillar} style={[styles.card, { backgroundColor: theme.card }]} testID={`notif-pillar-${pillar.toLowerCase()}`}>
              <View style={[styles.row, rtl && styles.rowRtl]}>
                <View style={[styles.pillarIcon, { backgroundColor: theme.soft }]}><PillarIcon pillar={pillar} size={28} color={theme.ink} /></View>
                <Text style={[styles.rowLabel, { flex: 1 }, rtl && styles.rtl]}>{translate(lang, PILLAR_KEYS[pillar])}</Text>
                <BrandSwitch testID={`notif-pillar-${pillar.toLowerCase()}-switch`} value={p.enabled} onValueChange={(v) => setPillar(pillar, { enabled: v })} on={theme.ink} />
              </View>
              {p.enabled ? (
                <>
                  <View style={[styles.chips, rtl && styles.rowRtl]}>
                    {(["daily", "every2", "weekly"] as const).map((f) => (
                      <Chip key={f} label={beta(lang, f === "daily" ? "freqDaily" : f === "every2" ? "freqEvery2" : "freqWeekly")} on={p.frequency === f} theme={theme} onPress={() => setPillar(pillar, { frequency: f })} />
                    ))}
                  </View>
                  <TimeChoice lang={lang} rtl={rtl} theme={theme} value={p.time} onChange={(time) => setPillar(pillar, { time })} testID={`notif-${pillar.toLowerCase()}-time`} />
                </>
              ) : null}
            </View>
          );
        })}

        {/* Mute */}
        <View style={[styles.card, { backgroundColor: theme.card }]} testID="notif-mute">
          <Text style={[styles.rowLabel, rtl && styles.rtl]}>{beta(lang, "notifMute")}</Text>
          {muted ? (
            <View style={[styles.row, { marginTop: 10 }, rtl && styles.rowRtl]}>
              <Text style={[styles.body, { flex: 1 }, rtl && styles.rtl]}>{beta(lang, "mutedUntil", { date: new Date(muted).toLocaleString(lang, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) })}</Text>
              <Chip label={beta(lang, "unmute")} on={false} theme={theme} onPress={() => save({ mutedUntil: null })} />
            </View>
          ) : (
            <View style={[styles.chips, rtl && styles.rowRtl]}>
              {([["mute1d", 1], ["mute3d", 3], ["mute1w", 7]] as const).map(([key, days]) => (
                <Chip key={key} label={beta(lang, key)} on={false} theme={theme} onPress={() => save({ mutedUntil: new Date(Date.now() + days * 86400000).toISOString() })} testID={`notif-${key}`} />
              ))}
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

function BrandSwitch({ on, ...props }: React.ComponentProps<typeof Switch> & { on: string }) {
  // activeThumbColor / activeTrackColor are react-native-web props (web is the beta platform).
  const web = { activeThumbColor: "#fff", activeTrackColor: on } as object;
  return <Switch {...props} {...web} trackColor={{ true: on, false: "#E8DCD8" }} thumbColor="#fff" ios_backgroundColor="#E8DCD8" />;
}

function Row({ label, body, rtl, children }: { label: string; body?: string; rtl: boolean; children: React.ReactNode }) {
  return (
    <View style={[styles.row, rtl && styles.rowRtl]}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowLabel, rtl && styles.rtl]}>{label}</Text>
        {body ? <Text style={[styles.body, rtl && styles.rtl]}>{body}</Text> : null}
      </View>
      {children}
    </View>
  );
}

function Chip({ label, on, theme, onPress, testID }: { label: string; on: boolean; theme: (typeof PHASE_THEME)[keyof typeof PHASE_THEME]; onPress: () => void; testID?: string }) {
  return (
    <Pressable testID={testID} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={onPress} style={[styles.chip, { borderColor: on ? theme.ink : theme.soft, backgroundColor: on ? theme.pill : "transparent" }]}>
      <Text style={[styles.chipText, { color: on ? theme.dark : theme.ink }]}>{label}</Text>
    </Pressable>
  );
}

function TimeChoice({ lang, rtl, theme, value, onChange, testID }: { lang: string; rtl: boolean; theme: (typeof PHASE_THEME)[keyof typeof PHASE_THEME]; value: string; onChange: (t: string) => void; testID?: string }) {
  const preset = value === PRESETS.morning ? "morning" : value === PRESETS.evening ? "evening" : "own";
  const [own, setOwn] = useState(preset === "own" ? value : "");
  const [showOwn, setShowOwn] = useState(preset === "own");
  const valid = TIME_RE.test(own);
  return (
    <View testID={testID}>
      <View style={[styles.chips, rtl && styles.rowRtl]}>
        <Chip label={`${beta(lang, "timeMorning")} · 08:00`} on={!showOwn && preset === "morning"} theme={theme} onPress={() => { setShowOwn(false); onChange(PRESETS.morning); }} />
        <Chip label={`${beta(lang, "timeEvening")} · 19:00`} on={!showOwn && preset === "evening"} theme={theme} onPress={() => { setShowOwn(false); onChange(PRESETS.evening); }} />
        <Chip label={beta(lang, "timeOwn")} on={showOwn} theme={theme} onPress={() => setShowOwn(true)} testID={testID ? `${testID}-own` : undefined} />
      </View>
      {showOwn ? (
        <View style={[styles.row, { marginTop: 8 }, rtl && styles.rowRtl]}>
          <TextInput
            testID={testID ? `${testID}-input` : undefined}
            value={own}
            onChangeText={(t) => { setOwn(t); if (TIME_RE.test(t)) onChange(t); }}
            placeholder="20:30"
            placeholderTextColor={BASE_THEME.muted}
            maxLength={5}
            style={[styles.timeInput, { borderColor: own && !valid ? "#B42318" : theme.soft }]}
          />
          {own && !valid ? <Text style={[styles.hint, { color: "#B42318", flex: 1 }]}>{beta(lang, "timeInvalid")}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  close: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  rowRtl: { flexDirection: "row-reverse" },
  rtl: { textAlign: "right", writingDirection: "rtl" },
  heading: { fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 34, color: BASE_THEME.dark, marginTop: 8, marginBottom: 6 },
  section: { fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 24, color: BASE_THEME.dark, marginTop: 10 },
  body: { fontFamily: FONT_BODY, fontSize: 13, lineHeight: 20, color: BASE_THEME.muted },
  hint: { fontFamily: FONT_BODY, fontSize: 11, color: BASE_THEME.muted, marginTop: 6 },
  card: { ...GLASS_SURFACE, borderWidth: 1, borderColor: BASE_THEME.border, borderRadius: 20, padding: 16, marginBottom: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  rowLabel: { fontFamily: FONT_BOLD, fontSize: 14, color: BASE_THEME.dark, marginBottom: 2 },
  divider: { height: 1, marginVertical: 14 },
  ask: { borderRadius: 16, padding: 14, marginTop: 14 },
  askTitle: { fontFamily: FONT_HEADING, fontWeight: "300", fontSize: 22, color: BASE_THEME.dark, marginBottom: 4 },
  askRow: { flexDirection: "row", gap: 10, marginTop: 12 },
  notice: { borderRadius: 12, padding: 12, marginTop: 12, fontFamily: FONT_BODY, fontSize: 13, lineHeight: 20, color: BASE_THEME.dark },
  primary: { flex: 1, borderRadius: 14, paddingVertical: 12, alignItems: "center" },
  primaryText: { fontFamily: FONT_BOLD, fontSize: 13, color: "#fff" },
  secondary: { flex: 1, borderRadius: 14, paddingVertical: 12, alignItems: "center", borderWidth: 1 },
  secondaryText: { fontFamily: FONT_MEDIUM, fontSize: 13 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  chip: { borderWidth: 1, borderRadius: 50, paddingHorizontal: 12, paddingVertical: 7 },
  chipText: { fontFamily: FONT_MEDIUM, fontSize: 12 },
  pillarIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  timeInput: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, width: 90, fontFamily: FONT_MEDIUM, fontSize: 14, color: BASE_THEME.dark, backgroundColor: "#fff" },
});
