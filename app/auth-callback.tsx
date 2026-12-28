import React, { useEffect, useState } from "react";
import { ActivityIndicator, Linking, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { beta } from "@/lib/betaLabels";
import { PASSWORD_RESET_KEY } from "@/components/AuthLanding";
import { router, useLocalSearchParams } from "expo-router";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { useCycle } from "@/context/CycleContext";
import { translate, isRTL } from "@/lib/i18n";
import {readAuthLanguage,authRedirectUrl} from "@/lib/authRedirect";

export default function AuthCallbackScreen() {
  const params = useLocalSearchParams<{
    code?: string | string[];
    error?: string | string[];
    error_description?: string | string[];
  }>();
  const { settings } = useCycle();
  const language = settings.language;
  const t = (key: string) => translate(language, key);
  const rtl = isRTL(language);
  const [message, setMessage] = useState(t("callbackLoading"));
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);
  // Password reset: after the emailed link signs her in, ask for a new password.
  const [resetting, setResetting] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [resetError, setResetError] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [nextRoute, setNextRoute] = useState<Parameters<typeof router.replace>[0]>("/");

  const code = Array.isArray(params.code) ? params.code[0] : params.code;
  const error = Array.isArray(params.error) ? params.error[0] : params.error;
  const errorDescription = Array.isArray(params.error_description)
    ? params.error_description[0]
    : params.error_description;

  useEffect(() => {
    let active = true;

    async function completeSignIn() {
      try {
        if (!isSupabaseConfigured || !supabase) {
          throw new Error(t("authNotConfigured"));
        }
        if (error) {
          throw new Error(errorDescription || error);
        }
        if (!code) {
          throw new Error(t("callbackErrorNoCode"));
        }

        const { data, error: exchangeError } =
          await supabase.auth.exchangeCodeForSession(code);

        if (exchangeError) throw exchangeError;
        if (!data.session) throw new Error(t("callbackErrorFailed"));

        if (active) {
          setMessage(t("callbackChecking"));
          const { data: profile, error: profileError } = await supabase
            .from("user_onboarding")
            .select("responses")
            .eq("user_id", data.session.user.id)
            .maybeSingle();
          if (profileError) throw profileError;
          // Re-verify the session before routing: route only the account
          // this code exchange actually signed in.
          const { data: current } = await supabase.auth.getUser();
          if (!current.user || current.user.id !== data.session.user.id) {
            throw new Error(t("callbackErrorFailed"));
          }
          const responses = (profile?.responses ?? {}) as Record<string, any>;
          const saved = (responses.cycleSettings ?? responses) as Record<string, any>;
          const lang=await readAuthLanguage();
          const target = saved.lastPeriodStart ? "/" : {pathname:"/onboarding",params:{lang:lang??language}};
          const resetAt = Number(await AsyncStorage.getItem(PASSWORD_RESET_KEY).catch(() => null));
          if (resetAt && Date.now() - resetAt < 24 * 60 * 60 * 1000) {
            if (active) { setNextRoute(target as never); setResetting(true); setLoading(false); setMessage(beta(lang ?? language, "newPasswordTitle")); }
            return;
          }
          if(active)router.replace(target as never);
        }
      } catch (caught: any) {
        if (active) {
          // "invalid flow state" means the PKCE code verifier stored when
          // Google sign-in started did not survive the round-trip (the
          // browser was switched, storage was blocked, or the page was
          // refreshed). Say so in plain language instead of showing the
          // raw Supabase error, and offer a direct retry.
          const raw = String(caught?.message || "");
          const isFlowState = /invalid flow state|no valid flow state/i.test(raw);
          setFailed(true);
          setLoading(false);
          setMessage(isFlowState ? t("callbackErrorFlowState") : raw || t("callbackErrorFailed"));
        }
      }
    }

    void completeSignIn();
    return () => {
      active = false;
    };
  }, [code, error, errorDescription]);

  // Restart Google sign-in from here, in the same browser tab, so the
  // PKCE verifier is stored and read back by the same storage.
  async function retryWithGoogle() {
    if (retrying) return;
    if (!isSupabaseConfigured || !supabase) {
      setMessage(t("authNotConfigured"));
      return;
    }
    setRetrying(true);
    try {
      const redirectTo = authRedirectUrl();
      const { data, error: authError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo, skipBrowserRedirect: Platform.OS !== "web" },
      });
      if (authError) throw authError;
      if (Platform.OS !== "web") {
        if (!data.url) throw new Error(t("authGoogleOpenFailed"));
        await Linking.openURL(data.url);
      }
    } catch (caught: any) {
      setMessage(caught?.message || t("authGoogleFailed"));
      setRetrying(false);
    }
  }

  async function saveNewPassword() {
    if (savingPassword || !supabase) return;
    if (newPassword.length < 8) { setResetError(t("authPasswordShort")); return; }
    setSavingPassword(true);
    setResetError("");
    const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
    setSavingPassword(false);
    if (updateError) { setResetError(updateError.message); return; }
    await AsyncStorage.removeItem(PASSWORD_RESET_KEY).catch(() => {});
    setMessage(beta(language, "passwordUpdated"));
    setTimeout(() => router.replace(nextRoute), 900);
  }

  if (resetting) {
    return (
      <View testID="reset-password" style={styles.container}>
        <Text style={[styles.message, { fontSize: 20 }, rtl && { writingDirection: "rtl" }]}>{message}</Text>
        <TextInput
          testID="reset-password-input"
          style={[styles.input, rtl && { textAlign: "right" }]}
          placeholder={beta(language, "newPasswordPlaceholder")}
          placeholderTextColor="#574C4E"
          secureTextEntry
          value={newPassword}
          onChangeText={setNewPassword}
        />
        {resetError ? <Text accessibilityRole="alert" style={styles.errorText}>{resetError}</Text> : null}
        <TouchableOpacity testID="reset-password-save" style={[styles.button, savingPassword && styles.buttonDisabled]} onPress={saveNewPassword} disabled={savingPassword}>
          {savingPassword ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{beta(language, "savePassword")}</Text>}
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, null]}>
      {loading && !failed ? <ActivityIndicator color="#7D5E69" size="large" /> : null}
      <Text style={[styles.message, rtl && { writingDirection: "rtl" }]}>{message}</Text>
      {failed ? (
        <>
          <TouchableOpacity
            style={[styles.button, retrying && styles.buttonDisabled]}
            onPress={retryWithGoogle}
            disabled={retrying}
          >
            {retrying ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={[styles.buttonText, rtl && { writingDirection: "rtl" }]}>{t("callbackRetryButton")}</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={styles.linkButton} onPress={() => router.replace("/onboarding")}>
            <Text style={[styles.linkText, rtl && { writingDirection: "rtl" }]}>{t("callbackReturnButton")}</Text>
          </TouchableOpacity>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FBF3E3",
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
    gap: 18,
  },
  message: {
    color: "#20141C",
    fontSize: 15,
    lineHeight: 23,
    textAlign: "center",
    maxWidth: 320,
  },
  button: {
    marginTop: 8,
    borderRadius: 24,
    backgroundColor: "#7D5E69",
    paddingHorizontal: 24,
    paddingVertical: 13,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: { color: "#fff", fontWeight: "600" },
  linkButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  linkText: { color: "#7D5E69", fontWeight: "600", fontSize: 14 },
  input: { width: "100%", maxWidth: 340, minHeight: 50, borderRadius: 16, borderWidth: 1, borderColor: "#F5E3E8", backgroundColor: "#FFFFFF", paddingHorizontal: 16, fontSize: 14, color: "#20141C" },
  errorText: { color: "#B42318", fontSize: 12, textAlign: "center" },
});
