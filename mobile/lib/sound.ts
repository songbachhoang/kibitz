import BoardSounds from '@/modules/board-sounds';
import Storage from 'expo-sqlite/kv-store';
import * as React from 'react';

// The sounds of the board and of right and wrong answers, made by scripts/make-sounds.mjs. They play over
// your music without stopping it, and an iPhone's silent switch turns them off.

export type Sound = 'move' | 'capture' | 'castle' | 'check' | 'promote' | 'mate' | 'right' | 'wrong' | 'done';

const KEY = 'matewise:sound';
let on = Storage.getItemSync(KEY) !== 'off';
const listeners = new Set<() => void>();

const soundOn = () => on;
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

/** Gets the sounds ready, so the first one isn't late. */
export const loadSounds = () => BoardSounds?.load();

export function play(name: Sound) {
  if (on) BoardSounds?.play(name);
}
