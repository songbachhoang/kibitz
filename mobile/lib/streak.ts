import { useStore } from '@/lib/use-store';
import Storage from 'expo-sqlite/kv-store';
import * as React from 'react';
import { dayOf, streakFrom, type Streak } from './streak-math';

export { dayOf, streakFrom, type Streak };

// The day streak: days you reviewed a game or trained (a lesson, a puzzle, a drill, a card). Kept
// as a short list of local dates on the phone; nothing leaves it.

const KEY = 'matewise:active-days';
const KEEP = 400;
const listeners = new Set<() => void>();
let days: string[] | null = null;

function load(): string[] {
  if (!days) {
    try {
      days = JSON.parse(Storage.getItemSync(KEY) ?? '[]') as string[];
    } catch {
      days = [];
    }
  }
  return days;
}

/** Marks today as active. Cheap to call often: it writes once a day. */
export function recordActivity(now = Date.now()) {
  const today = dayOf(now);
  const list = load();
  if (list.at(-1) === today) return;
  days = [...list, today].slice(-KEEP);
  Storage.setItemSync(KEY, JSON.stringify(days));
  listeners.forEach((l) => l());
}

export const getDays = load;
/** The days of a restored backup, joined with this phone's. */
export function setDays(list: string[]) {
  days = list.slice(-KEEP);
  cached = null;
  Storage.setItemSync(KEY, JSON.stringify(days));
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

let cached: { key: string; value: Streak } | null = null;
function snapshot(): Streak {
  const list = load();
  const key = `${list.at(-1) ?? ''}|${list.length}|${dayOf(Date.now())}`;
  if (cached?.key !== key) cached = { key, value: streakFrom(list) };
  return cached.value;
}

/** Days trained; a new list each time one is added. */
export const useDays = () => useStore(subscribe, load);
export const useStreak = () => useStore(subscribe, snapshot);
