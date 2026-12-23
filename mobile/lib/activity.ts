import Storage from 'expo-sqlite/kv-store';
import * as React from 'react';
import { dayOf } from './streak-math';

// Two small logs on the phone: what got done today that no other store records (an opening exit
// found, for Today's 3), and what you opened last in each school (for "Pick up where you left off").

const DONE = 'matewise:done-today';
const RECENT = 'matewise:recent';
const KEEP = 8;

/** Something you opened that can be picked up again; Home reads its progress from the stores. */
export type RecentKind = 'theme' | 'easy' | 'endgame' | 'trap' | 'drill' | 'opening';
export type Recent = { kind: RecentKind; id: string; at: number };

const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
function read<T>(key: string, fallback: T): T {
  try {
    return (JSON.parse(Storage.getItemSync(key) ?? 'null') as T) ?? fallback;
  } catch {
    return fallback;
  }
}
const cache = new Map<string, unknown>();
function write(key: string, value: unknown) {
  Storage.setItemSync(key, JSON.stringify(value));
  cache.set(key, value);
  listeners.forEach((l) => l());
}
function snap<T>(key: string, fallback: T): T {
  if (!cache.has(key)) cache.set(key, read(key, fallback));
  return cache.get(key) as T;
}

type Done = { day: string; keys: string[] };
const NO_DONE: Done = { day: '', keys: [] };

/** Marks something done today (an opening exit found, say). */
export function markDone(key: string) {
  const today = dayOf(Date.now());
  const d = snap<Done>(DONE, NO_DONE);
  const keys = d.day === today ? d.keys : [];
  if (!keys.includes(key)) write(DONE, { day: today, keys: [...keys, key] });
}

/** Keys marked done today (empty once the day turns). */
export function useDoneToday(): string[] {
  const d = React.useSyncExternalStore(subscribe, () => snap<Done>(DONE, NO_DONE));
  return d.day === dayOf(Date.now()) ? d.keys : NO_DONE.keys;
}

/** Notes that you opened something worth coming back to; the newest per item is kept. */
export function noteOpened(kind: RecentKind, id: string) {
  const list = snap<Recent[]>(RECENT, []);
  if (list[0]?.kind === kind && list[0].id === id) return;
  write(RECENT, [{ kind, id, at: Date.now() }, ...list.filter((r) => r.kind !== kind || r.id !== id)].slice(0, KEEP));
}

const NO_RECENT: Recent[] = [];
export const useRecent = () => React.useSyncExternalStore(subscribe, () => snap<Recent[]>(RECENT, NO_RECENT));
