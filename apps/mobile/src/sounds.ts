import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { speak, stopSpeaking } from './speak';

/** The website's recordings, bundled into the app. Metro needs require() for asset files. */
/* eslint-disable @typescript-eslint/no-require-imports */
const CLIPS: Record<string, number> = {
  amb: require('../../client/public/sounds/amb.mp3'),
  bear: require('../../client/public/sounds/bear.mp3'),
  bee: require('../../client/public/sounds/bee.mp3'),
  bird: require('../../client/public/sounds/bird.mp3'),
  bus: require('../../client/public/sounds/bus.mp3'),
  car: require('../../client/public/sounds/car.mp3'),
  cat: require('../../client/public/sounds/cat.mp3'),
  cow: require('../../client/public/sounds/cow.mp3'),
  cricket: require('../../client/public/sounds/cricket.mp3'),
  dog: require('../../client/public/sounds/dog.mp3'),
  donkey: require('../../client/public/sounds/donkey.mp3'),
  duck: require('../../client/public/sounds/duck.mp3'),
  elephant: require('../../client/public/sounds/elephant.mp3'),
  fire: require('../../client/public/sounds/fire.mp3'),
  frog: require('../../client/public/sounds/frog.mp3'),
  goat: require('../../client/public/sounds/goat.mp3'),
  heli: require('../../client/public/sounds/heli.mp3'),
  hen: require('../../client/public/sounds/hen.mp3'),
  horse: require('../../client/public/sounds/horse.mp3'),
  lion: require('../../client/public/sounds/lion.mp3'),
  monkey: require('../../client/public/sounds/monkey.mp3'),
  mouse: require('../../client/public/sounds/mouse.mp3'),
  owl: require('../../client/public/sounds/owl.mp3'),
  pig: require('../../client/public/sounds/pig.mp3'),
  rooster: require('../../client/public/sounds/rooster.mp3'),
  sheep: require('../../client/public/sounds/sheep.mp3'),
  ship: require('../../client/public/sounds/ship.mp3'),
  tractor: require('../../client/public/sounds/tractor.mp3'),
  train: require('../../client/public/sounds/train.mp3'),
  wolf: require('../../client/public/sounds/wolf.mp3'),
};
const TONES = {
  tap: require('../assets/tones/tap.wav'),
  correct: require('../assets/tones/correct.wav'),
  streak: require('../assets/tones/streak.wav'),
  wrong: require('../assets/tones/wrong.wav'),
  fanfare: require('../assets/tones/fanfare.wav'),
  bar1: require('../assets/tones/bar1.wav'),
  bar2: require('../assets/tones/bar2.wav'),
  bar3: require('../assets/tones/bar3.wav'),
  bar4: require('../assets/tones/bar4.wav'),
  bar5: require('../assets/tones/bar5.wav'),
  bar6: require('../assets/tones/bar6.wav'),
} as const;
/* eslint-enable @typescript-eslint/no-require-imports */

export type Tone = keyof typeof TONES;

const SOUND_KEY = 'kiyuv.sound';
export const isSoundOn = (): boolean => globalThis.localStorage?.getItem(SOUND_KEY) !== '0';
export function setSoundOn(on: boolean): void {
  localStorage.setItem(SOUND_KEY, on ? '1' : '0');
  if (!on) stopSound();
}

const effects = new Map<Tone, AudioPlayer>();

/** Short effects are kept loaded so they start at once. */
export function playTone(tone: Tone): void {
  if (!isSoundOn()) return;
  try {
    let player = effects.get(tone);
    if (!player) {
      player = createAudioPlayer(TONES[tone]);
      effects.set(tone, player);
    }
    void player.seekTo(0);
    player.play();
  } catch {
    // Sound effects are optional.
  }
}

let current: AudioPlayer | null = null;

export function stopSound(): void {
  stopSpeaking();
  current?.remove();
  current = null;
}

/** Plays a recording, or says the words when there is none or it cannot play. */
export function playClip(clip: string | undefined, words: string): void {
  stopSound();
  if (!isSoundOn()) return;
  const source = clip ? CLIPS[clip] : undefined;
  if (source === undefined) {
    speak(words);
    return;
  }
  try {
    current = createAudioPlayer(source);
    current.play();
  } catch {
    speak(words);
  }
}
