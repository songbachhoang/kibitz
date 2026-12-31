import { useStore } from '@/lib/use-store';
import { useLevelInfo } from '@/lib/level';
import { addGames, removeGame } from '@/lib/my-games';
import { recordActivity } from '@/lib/streak';
import type { PlayPrefs } from '@lib/backup';
import { firstBot, getBot, type Bot } from '@lib/bots';
import { newGame, toMeta, worthKeeping, yourMoves, type PlayGame } from '@lib/play';
import type { Side } from '@lib/types';
import Storage from 'expo-sqlite/kv-store';
import { router } from 'expo-router';
import * as React from 'react';

// The games you're playing in the app, kept on the phone from your first move until they end (or you
// remove them). A finished one moves to your games, where it's reviewed like any other.

const GAMES = 'matewise:playing';
const PREFS = 'matewise:play-prefs';
/** Unfinished games kept. */
export const KEEP = 12;

export type PlaySide = Side | 'random';
/** What you chose last. No bot until you pick one: the first follows your rating. */
type Prefs = PlayPrefs;

/** The side you get: drawn now when you chose random. */
export const drawSide = (s: PlaySide): Side => (s === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : s);

const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
function load<T>(key: string, fallback: T): T {
  try {
    return (JSON.parse(Storage.getItemSync(key) ?? 'null') as T) ?? fallback;
  } catch {
    return fallback;
  }
}

let games: PlayGame[] | null = null;
let prefs: Prefs | null = null;
/** Started, but you haven't moved yet: nothing to come back to. */
const fresh = new Map<string, PlayGame>();

const list = () => (games ??= load<PlayGame[]>(GAMES, []));
function store(next: PlayGame[]) {
  games = next.slice(0, KEEP);
  Storage.setItemSync(GAMES, JSON.stringify(games));
  listeners.forEach((l) => l());
}

export const getUnfinished = list;
export const setUnfinished = store;
/** Unfinished games, the last played first. */
export const useUnfinished = () => useStore(subscribe, list);
export const getPlay = (id: string) => fresh.get(id) ?? list().find((g) => g.id === id);

export function savePlay(g: PlayGame) {
  if (yourMoves(g) === 0) {
    fresh.set(g.id, g);
    // Every move taken back: it's a new game again.
    if (list().some((x) => x.id === g.id)) store(list().filter((x) => x.id !== g.id));
    return;
  }
  fresh.delete(g.id);
  store([g, ...list().filter((x) => x.id !== g.id)]);
}

export function removePlay(id: string) {
  fresh.delete(id);
  store(list().filter((g) => g.id !== id));
}

/** The game is over: it joins your games, unless it was too short to say anything about. */
export function finishPlay(g: PlayGame) {
  removePlay(g.id);
  if (!worthKeeping(g)) return;
  addGames([toMeta(g)]);
  recordActivity();
}

/** Taking a move back after the end: the game is on again, so it leaves your games. */
export function reopenPlay(g: PlayGame) {
  removeGame(g.id);
  savePlay(g);
}

export const getPrefs = () => (prefs ??= load<Prefs>(PREFS, {}));
export function setPrefs(patch: Prefs) {
  prefs = { ...getPrefs(), ...patch };
  Storage.setItemSync(PREFS, JSON.stringify(prefs));
  listeners.forEach((l) => l());
}

/** The bot you'd play now: your last pick, else one a little below your rating. */
export function usePlayPrefs(): { bot: Bot; suggested: Bot; side: PlaySide } {
  const p = useStore(subscribe, getPrefs);
  const { level, rated } = useLevelInfo();
  const suggested = firstBot(level, rated);
  return { bot: getBot(p.bot) ?? suggested, suggested, side: p.side ?? 'random' };
}

/** Starts a game and opens it. `again`: in place of the one that just ended. */
export function startPlay(args: Parameters<typeof newGame>[0], again = false) {
  const g = newGame(args, Date.now());
  savePlay(g);
  const to = { pathname: '/play/[id]' as const, params: { id: g.id } };
  if (again) router.replace(to);
  else router.push(to);
}
