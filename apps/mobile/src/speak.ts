import * as Speech from 'expo-speech';

const KEY = 'kiyuv.voice';

export const savedVoice = (): string | null => localStorage.getItem(KEY);
export function setVoice(id: string | null): void {
  if (id) localStorage.setItem(KEY, id);
  else localStorage.removeItem(KEY);
}

/** The English voices on this phone. */
export async function englishVoices(): Promise<{ id: string; label: string }[]> {
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    return voices
      .filter((v) => v.language.toLowerCase().startsWith('en'))
      .map((v) => ({ id: v.identifier, label: `${v.name} (${v.language})` }));
  } catch {
    return [];
  }
}

/** Reads a short phrase slowly and softly. Only called when a Listen button is pressed. */
export function speak(phrase: string): void {
  if (!phrase.trim()) return;
  stopSpeaking();
  const voice = savedVoice();
  Speech.speak(phrase, { language: 'en-US', rate: 0.88, pitch: 1.12, ...(voice ? { voice } : {}) });
}

export function stopSpeaking(): void {
  // Speech is optional, so a device without a voice is ignored.
  Speech.stop().catch(() => {});
}
