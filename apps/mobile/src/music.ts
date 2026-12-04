import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { AppState } from 'react-native';
import { isSoundOn } from './sounds';

const KEY = 'kiyuv.music';
const VOLUME_KEY = 'kiyuv.music.volume';
const DEFAULT_VOLUME = 0.5;
let player: AudioPlayer | null = null;
/** Music belongs to the signed-in app, never to the sign-in or PIN screens. */
let unlocked = false;
let inRound = false;

export const isMusicOn = (): boolean => localStorage.getItem(KEY) !== '0';

export function getMusicVolume(): number {
  const saved = localStorage.getItem(VOLUME_KEY);
  const n = saved === null ? DEFAULT_VOLUME : Number(saved);
  return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : DEFAULT_VOLUME;
}

/** Starts or stops the quiet loop to match the settings. */
export function applyMusic(): void {
  try {
    if (!unlocked || !isMusicOn() || !isSoundOn() || AppState.currentState !== 'active') {
      player?.pause();
      return;
    }
    if (!player) {
      // Metro needs require() for asset files.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      player = createAudioPlayer(require('../assets/tones/music.wav'));
      player.loop = true;
    }
    // Quieter during a round, so it never competes with thinking.
    player.volume = getMusicVolume() * (inRound ? 0.18 : 0.36);
    player.play();
  } catch {
    // Music is optional.
  }
}

export function setMusicOn(on: boolean): void {
  localStorage.setItem(KEY, on ? '1' : '0');
  applyMusic();
}

export function setMusicVolume(value: number): void {
  localStorage.setItem(VOLUME_KEY, String(Math.min(1, Math.max(0, value))));
  applyMusic();
}

export function setMusicUnlocked(next: boolean): void {
  unlocked = next;
  applyMusic();
}

export function setMusicInRound(next: boolean): void {
  inRound = next;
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
