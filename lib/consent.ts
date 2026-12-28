// Sign-up consent (beta v1). The three boxes are ticked before the account
// exists, so the answer is kept on the phone (and, for email sign-up, in the
// account's sign-up details) until moonii can save it to the account as
// betaExtras.consent with the date, time and document version.
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { BetaExtras, ConsentRecord } from "@/lib/betaExtras";
import { LEGAL_VERSION } from "@/lib/legal";

const PENDING_KEY = "moonii:consent:pending";
export type ConsentTicks = { over18: boolean; healthData: boolean; policyAndAgreement: boolean };
export const NO_TICKS: ConsentTicks = { over18: false, healthData: false, policyAndAgreement: false };
export const allTicked = (t: ConsentTicks) => t.over18 && t.healthData && t.policyAndAgreement;

export function recordFor(ticks: ConsentTicks, acceptedAt = new Date().toISOString()): ConsentRecord | null {
  return allTicked(ticks) ? { version: LEGAL_VERSION, acceptedAt, over18: true, healthData: true, policyAndAgreement: true } : null;
}

export function isValidRecord(r: unknown): r is ConsentRecord {
  const c = r as ConsentRecord | null;
  return !!c && c.version === LEGAL_VERSION && typeof c.acceptedAt === "string" && c.over18 === true && c.healthData === true && c.policyAndAgreement === true;
}

export const hasCurrentConsent = (extras: BetaExtras) => extras.consent.some(isValidRecord);

/** Keep (or clear) the ticks on this phone while she signs up. */
export async function savePending(ticks: ConsentTicks): Promise<void> {
  const record = recordFor(ticks);
  if (record) await AsyncStorage.setItem(PENDING_KEY, JSON.stringify(record));
  else await AsyncStorage.removeItem(PENDING_KEY);
}

export async function readPending(): Promise<ConsentRecord | null> {
  try {
    const raw = await AsyncStorage.getItem(PENDING_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return isValidRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export const clearPending = () => AsyncStorage.removeItem(PENDING_KEY);
