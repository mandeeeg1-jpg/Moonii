// Install-as-an-app helpers (beta v1, web only).
import { Platform } from "react-native";

export type InstallPlatform = "ios" | "android" | "other";

let deferredPrompt: any = null;
const listeners = new Set<() => void>();

if (Platform.OS === "web" && typeof window !== "undefined") {
  // Chrome on Android fires this when moonii can be installed; keep it so the
  // "Install moonii" button can open Chrome's own install dialog.
  window.addEventListener("beforeinstallprompt", (e: any) => {
    e.preventDefault();
    deferredPrompt = e;
    listeners.forEach((l) => l());
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    listeners.forEach((l) => l());
  });
}

export function onInstallAvailabilityChange(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function canPromptInstall() {
  return !!deferredPrompt;
}

export async function promptInstall(): Promise<boolean> {
  if (!deferredPrompt) return false;
  deferredPrompt.prompt();
  const choice = await deferredPrompt.userChoice.catch(() => null);
  deferredPrompt = null;
  return choice?.outcome === "accepted";
}

/** True when moonii is running as an installed app (home-screen icon). */
export function isInstalled(): boolean {
  if (Platform.OS !== "web" || typeof window === "undefined") return true;
  const standalone = window.matchMedia?.("(display-mode: standalone)")?.matches;
  return !!standalone || (window.navigator as any).standalone === true;
}

export function installPlatform(): InstallPlatform {
  if (Platform.OS !== "web" || typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent || "";
  const iPadOS = navigator.platform === "MacIntel" && (navigator as any).maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/i.test(ua) || iPadOS) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "other";
}

/** iPhone: Add to Home Screen only works from Safari. */
export function isIosSafari(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return installPlatform() === "ios" && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA|Instagram|FBAN|FBAV|Line\//i.test(ua);
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (Platform.OS !== "web" || typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
  try {
    return await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  } catch {
    return null;
  }
}
