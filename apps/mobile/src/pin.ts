import { PIN_FRESH_PARENT_MS, validateStrongPin } from '@kiyuv/shared';
import { createPin, hasPin, unlockWithPin } from './account';

// The server is the only place a PIN is stored or checked. This phone only remembers, in
// memory, whether one exists and when it was last entered.
const configured = new Map<string, boolean>();
const verifiedAt = new Map<string, number>();

export async function refreshPinConfigured(uid: string): Promise<boolean> {
  const answer = await hasPin(uid);
  configured.set(uid, answer);
  return answer;
}

export const hasConfiguredPin = (uid: string): boolean => configured.get(uid) === true;

export const recordPinVerifiedNow = (uid: string): void => {
  verifiedAt.set(uid, Date.now());
};

export const isPinFreshForParentAction = (uid: string): boolean =>
  Date.now() - (verifiedAt.get(uid) ?? 0) < PIN_FRESH_PARENT_MS;

export const clearParentPin = (uid: string): void => {
  verifiedAt.delete(uid);
};

function friendly(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  if (/unavailable|not-found|internal|network/.test(code)) {
    return 'Cannot reach the PIN service right now. Check your connection and try again.';
  }
  if (code.includes('unauthenticated')) return 'Please sign in again.';
  if (/failed-precondition|permission-denied/.test(code)) {
    return (error as Error).message || 'Please sign in again with your provider, then retry.';
  }
  return 'Something went wrong. Please try again.';
}

export async function saveParentPin(uid: string, pin: string): Promise<void> {
  const strength = validateStrongPin(pin);
  if (!strength.valid) throw new Error(strength.reason);
  try {
    await createPin(pin);
  } catch (error) {
    throw new Error(friendly(error));
  }
  configured.set(uid, true);
  recordPinVerifiedNow(uid);
}

export async function checkParentPin(uid: string, pin: string): Promise<{ ok: boolean; message?: string }> {
  try {
    const answer = await unlockWithPin(pin);
    if (answer.ok) {
      recordPinVerifiedNow(uid);
      return { ok: true };
    }
    return { ok: false, message: answer.message || 'Incorrect PIN. Please try again.' };
  } catch (error) {
    // Fail closed: when the server cannot be reached the phone stays locked.
    return { ok: false, message: friendly(error) };
  }
}
