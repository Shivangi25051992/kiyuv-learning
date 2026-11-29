import * as Speech from 'expo-speech';

/** Reads a short phrase slowly and softly. Only called when a Listen button is pressed. */
export function speak(phrase: string): void {
  if (!phrase.trim()) return;
  stopSpeaking();
  Speech.speak(phrase, { language: 'en-US', rate: 0.88, pitch: 1.12 });
}

export function stopSpeaking(): void {
  // Speech is optional, so a device without a voice is ignored.
  Speech.stop().catch(() => {});
}
