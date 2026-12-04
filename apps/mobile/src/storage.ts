import AsyncStorage from '@react-native-async-storage/async-storage';

const memory = new Map<string, string>();
const PREFIXES = ['kiyuv.daily', 'kiyuv.feeling', 'kiyuv.look', 'kiyuv.sound', 'kiyuv.music', 'kiyuv.companion', 'kiyuv.voice', 'kiyuv_round', 'kiyuv_unlockedAt', 'kiyuv.activekid'];
const kept = (key: string): boolean => PREFIXES.some((p) => key.startsWith(p));

const shim = {
  getItem: (key: string): string | null => memory.get(key) ?? null,
  setItem: (key: string, value: string): void => {
    memory.set(key, value);
    AsyncStorage.setItem(key, value).catch(() => {});
  },
  removeItem: (key: string): void => {
    memory.delete(key);
    AsyncStorage.removeItem(key).catch(() => {});
  },
};

/** Loads saved notes into memory. Call once before the first screen is drawn. */
export async function prepareStorage(): Promise<void> {
  Object.defineProperty(globalThis, 'localStorage', { value: shim, configurable: true });
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter(kept);
    for (const [key, value] of await AsyncStorage.multiGet(keys)) {
      if (value !== null) memory.set(key, value);
    }
  } catch {
    // Without storage the notes simply start fresh.
  }
}

/** Forgets one family's notes from memory when they sign out. */
export function forgetFamilyNotes(uid: string): void {
  for (const key of [...memory.keys()]) if (key.includes(uid)) memory.delete(key);
}
