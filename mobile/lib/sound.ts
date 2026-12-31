import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import Storage from 'expo-sqlite/kv-store';
import * as React from 'react';

// The sounds of the board and of right and wrong answers, made by scripts/make-sounds.mjs. They play over
// your music without stopping it, and the phone's silent switch turns them off.

const SOURCES = {
  move: require('@/assets/sounds/move.wav'),
  capture: require('@/assets/sounds/capture.wav'),
  castle: require('@/assets/sounds/castle.wav'),
  check: require('@/assets/sounds/check.wav'),
  promote: require('@/assets/sounds/promote.wav'),
  mate: require('@/assets/sounds/mate.wav'),
  right: require('@/assets/sounds/right.wav'),
  wrong: require('@/assets/sounds/wrong.wav'),
  done: require('@/assets/sounds/done.wav'),
};
export type Sound = keyof typeof SOURCES;

const KEY = 'matewise:sound';
let on = Storage.getItemSync(KEY) !== 'off';
const listeners = new Set<() => void>();

export const soundOn = () => on;
export function setSoundOn(value: boolean) {
  on = value;
  Storage.setItemSync(KEY, value ? 'on' : 'off');
  listeners.forEach((f) => f());
  if (value) play('move');
}
export const useSoundOn = () =>
  React.useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    soundOn,
    soundOn
  );

// Two players per sound, taken in turns: quick moves overlap instead of cutting each other off.
const players = new Map<Sound, { all: AudioPlayer[]; next: number }>();
let ready = false;

function player(name: Sound) {
  let p = players.get(name);
  if (!p) players.set(name, (p = { all: [createAudioPlayer(SOURCES[name]), createAudioPlayer(SOURCES[name])], next: 0 }));
  p.next = 1 - p.next;
  return p.all[p.next];
}

/** Gets the sounds ready, so the first one isn't late. */
export function loadSounds() {
  if (ready) return;
  ready = true;
  try {
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => undefined);
    (Object.keys(SOURCES) as Sound[]).forEach(player);
  } catch {
    // no sound on this phone
  }
}

export function play(name: Sound) {
  if (!on) return;
  loadSounds();
  try {
    const p = player(name);
    p.seekTo(0).catch(() => undefined);
    p.play();
  } catch {
    // no sound is no reason to stop
  }
}
