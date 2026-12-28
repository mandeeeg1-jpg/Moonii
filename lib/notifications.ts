// Web push notifications (beta v1). The app only asks permission, subscribes
// this phone and saves the subscription; the reminders themselves are sent
// by the moonii reminder service (supabase/functions/send-reminders), which
// reads her notification settings from her account.
import { Platform } from "react-native";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { installPlatform, isInstalled, registerServiceWorker } from "@/lib/pwa";

const VAPID_PUBLIC_KEY = process.env.EXPO_PUBLIC_VAPID_PUBLIC_KEY ?? "";

export type PushStatus =
  | "on"            // permission granted and this phone is subscribed
  | "off"           // not asked yet / turned off
  | "denied"        // she said no in the phone's prompt (change in phone settings)
  | "needs-install" // iPhone: notifications only work from the home-screen app
  | "unsupported"   // this browser cannot receive notifications
  | "not-configured"; // reminder service key not set yet (VAPID key missing)

export function pushSupported(): boolean {
  return Platform.OS === "web" && typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator && "PushManager" in window;
}

export function currentPermission(): NotificationPermission | "unsupported" {
  return pushSupported() ? Notification.permission : "unsupported";
}

/** What to show before she turns notifications on. */
export function preflightStatus(): PushStatus {
  if (installPlatform() === "ios" && !isInstalled()) return "needs-install";
  if (!pushSupported()) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  return "off";
}

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

/** Ask the phone for permission and subscribe it. Call only from a tap. */
export async function enablePush(userId: string | null): Promise<PushStatus> {
  const pre = preflightStatus();
  if (pre !== "off") return pre;
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "denied" : "off";
  if (!VAPID_PUBLIC_KEY) return "not-configured";
  const reg = (await registerServiceWorker()) ?? (await navigator.serviceWorker.ready);
  const existing = await reg.pushManager.getSubscription();
  const sub = existing ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) }));
  const json = sub.toJSON() as { endpoint: string; keys?: { p256dh?: string; auth?: string } };
  if (userId && isSupabaseConfigured && supabase) {
    await supabase.from("push_subscriptions").upsert(
      { user_id: userId, endpoint: json.endpoint, p256dh: json.keys?.p256dh ?? "", auth: json.keys?.auth ?? "", user_agent: navigator.userAgent.slice(0, 300) },
      { onConflict: "endpoint" }
    );
  }
  return "on";
}

/** Unsubscribe this phone (settings stay saved). */
export async function disablePush(): Promise<void> {
  if (!pushSupported()) return;
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  const endpoint = sub.endpoint;
  await sub.unsubscribe().catch(() => {});
  if (isSupabaseConfigured && supabase) await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
}
