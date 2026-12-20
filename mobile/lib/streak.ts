import Storage from 'expo-sqlite/kv-store';
import * as React from 'react';

// The day streak: days you reviewed a game or trained (a lesson, a puzzle, a drill, a card). Kept
// as a short list of local dates on the phone; nothing leaves it.

const KEY = 'matewise:active-days';
const KEEP = 400;
const listeners = new Set<() => void>();
let days: string[] | null = null;

/** Local calendar date, "2026-12-20". */
export function dayOf(t: number) {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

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

export type Streak = {
  /** Days in a row, ending today, or yesterday if today isn't done yet. */
  count: number;
  /** Whether today already counts. */
  today: boolean;
  /** The last seven days, oldest first: active or not. */
  week: { day: string; label: string; active: boolean }[];
};

export function streakFrom(list: string[], now = Date.now()): Streak {
  const active = new Set(list);
  const DAY = 86_400_000;
  const today = active.has(dayOf(now));
  let count = 0;
  // Count back from today (or yesterday, when today isn't done yet). Noon avoids DST edges.
  const noon = new Date(now);
  noon.setHours(12, 0, 0, 0);
  for (let t = noon.getTime() - (today ? 0 : DAY); active.has(dayOf(t)); t -= DAY) count++;
  const week = Array.from({ length: 7 }, (_, i) => {
    const t = noon.getTime() - (6 - i) * DAY;
    return { day: dayOf(t), label: new Date(t).toLocaleDateString(undefined, { weekday: 'narrow' }), active: active.has(dayOf(t)) };
  });
  return { count, today, week };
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

export const useStreak = () => React.useSyncExternalStore(subscribe, snapshot);
