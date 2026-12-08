import type { GameSummary } from '@lib/pattern';
import type { Theme } from '@lib/positional';
import type { Card } from '@lib/srs';
import Storage from 'expo-sqlite/kv-store';
import * as React from 'react';

// What Kibitz keeps on the phone (SQLite key-value, no server): the review deck of your turning
// points, a summary per lesson game for "your pattern", and practice progress per theme.
const DECK = 'kibitz:deck';
const GAMES = 'kibitz:lesson-games';
const PRACTICE = 'kibitz:practice';
const SETTINGS = 'kibitz:settings';

/** Choices you make in the app. Rewording is off until you turn it on. */
export type Settings = { reword?: boolean };
const EMPTY_SETTINGS: Settings = {};

export type PracticeStats = Partial<Record<Theme, { solved: string[]; firstTry: number }>>;

const EMPTY_DECK: Card[] = [];
const EMPTY_GAMES: GameSummary[] = [];
const EMPTY_PRACTICE: PracticeStats = {};

const cache = new Map<string, unknown>();
const listeners = new Set<() => void>();

function get<T>(key: string, fallback: T): T {
  if (!cache.has(key)) {
    let value = fallback;
    try {
      const raw = Storage.getItemSync(key);
      if (raw) value = JSON.parse(raw) as T;
    } catch {
      // A broken entry reads as empty rather than crashing the app.
    }
    cache.set(key, value);
  }
  return cache.get(key) as T;
}

function set<T>(key: string, value: T) {
  Storage.setItemSync(key, JSON.stringify(value));
  cache.set(key, value);
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

function useStored<T>(key: string, fallback: T): T {
  return React.useSyncExternalStore(subscribe, () => get(key, fallback));
}

export const getDeck = () => get(DECK, EMPTY_DECK);
export const setDeck = (d: Card[]) => set(DECK, d);
export const useDeck = () => useStored(DECK, EMPTY_DECK);

export const getGames = () => get(GAMES, EMPTY_GAMES);
export const setGames = (g: GameSummary[]) => set(GAMES, g);
export const useGames = () => useStored(GAMES, EMPTY_GAMES);

export const getPractice = () => get(PRACTICE, EMPTY_PRACTICE);
export const usePractice = () => useStored(PRACTICE, EMPTY_PRACTICE);

/** Records a finished practice puzzle once; first-try solves count toward the theme's score. */
export function recordPractice(theme: Theme, id: string, firstTry: boolean) {
  const all = getPractice();
  const t = all[theme] ?? { solved: [], firstTry: 0 };
  if (t.solved.includes(id)) return;
  set(PRACTICE, { ...all, [theme]: { solved: [...t.solved, id], firstTry: t.firstTry + (firstTry ? 1 : 0) } });
}

export const useSettings = () => useStored(SETTINGS, EMPTY_SETTINGS);
export const setSettings = (patch: Partial<Settings>) => set(SETTINGS, { ...get(SETTINGS, EMPTY_SETTINGS), ...patch });
