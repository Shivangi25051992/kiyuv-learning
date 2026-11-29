import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { AppState } from 'react-native';

const KEY = 'kiyuv.music';
let player: AudioPlayer | null = null;

export const isMusicOn = (): boolean => localStorage.getItem(KEY) !== '0';

/** Starts or stops the quiet loop to match the setting. */
export function applyMusic(): void {
  try {
    if (!isMusicOn() || AppState.currentState !== 'active') {
      player?.pause();
      return;
    }
    if (!player) {
      // Metro needs require() for asset files.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      player = createAudioPlayer(require('../assets/tones/music.wav'));
      player.loop = true;
      player.volume = 0.18;
    }
    player.play();
  } catch {
    // Music is optional.
  }
}

export function setMusicOn(on: boolean): void {
  localStorage.setItem(KEY, on ? '1' : '0');
  applyMusic();
}

/** Music stops while the app is in the background. */
export function followAppState(): () => void {
  const subscription = AppState.addEventListener('change', applyMusic);
  return () => {
    subscription.remove();
    player?.pause();
  };
}
