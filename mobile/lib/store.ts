import type { EasySet } from '@lib/easy-sets';
import type { GameSummary } from '@lib/pattern';
import type { LessonProgress } from '@lib/opening-lesson';
import type { Theme } from '@lib/positional';
import type { Card } from '@lib/srs';
import Storage from 'expo-sqlite/kv-store';
import { recordActivity } from './streak';
import * as React from 'react';

// What Matewise keeps on the phone (SQLite key-value, no server): the review deck of your turning
// points, a summary per lesson game for "your pattern", practice progress per theme, the endgame
// school's results, trap school and the beginners' Start here path (`kibitz:basics`).
const DECK = 'kibitz:deck';
const GAMES = 'kibitz:lesson-games';
const PRACTICE = 'kibitz:practice';
const ENDGAMES = 'kibitz:endgames';
const DRILLS = 'kibitz:drills';
const TRAP_PROGRESS = 'kibitz:traps';
const BASICS = 'kibitz:basics';
const OPENING_LESSONS = 'matewise:opening-lessons';

/** Trap school: per trap, whether you found the punish yourself (first try or after a miss). */
export type TrapStats = Record<string, { found: boolean; firstTry: boolean; at: number }>;
export type PracticeStats = Partial<Record<Theme, { solved: string[]; firstTry: number }>>;
/** Per endgame: finished tries, the first time the goal was reached, and the fewest moves it took. */
export type EndgameStats = Record<string, { tries: number; doneAt?: number; bestMoves?: number }>;
/**
 * Opening drills, by line id and side ("italian:giuoco-pianissimo-canal-variation:w"). `plies`: how
 * long the line was at its last clean run (lines can grow when the book is rebuilt; see isLearned).
 */
export type DrillStats = Record<string, { runs: number; clean: number; plies?: number }>;

const EMPTY_DECK: Card[] = [];
const EMPTY_GAMES: GameSummary[] = [];
const EMPTY_PRACTICE: PracticeStats = {};
const EMPTY_ENDGAMES: EndgameStats = {};
const EMPTY_DRILLS: DrillStats = {};
const EMPTY_TRAPS: TrapStats = {};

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
  recordActivity(); // anything saved here is training done today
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

export const useEndgames = () => useStored(ENDGAMES, EMPTY_ENDGAMES);

/** Records a finished play-out of an endgame: reached the goal or not, in how many of your moves. */
export function recordEndgame(id: string, success: boolean, moves: number) {
  const all = get(ENDGAMES, EMPTY_ENDGAMES);
  const e = all[id] ?? { tries: 0 };
  set(ENDGAMES, {
    ...all,
    [id]: {
      tries: e.tries + 1,
      doneAt: e.doneAt ?? (success ? Date.now() : undefined),
      bestMoves: success ? Math.min(moves, e.bestMoves ?? Infinity) : e.bestMoves,
    },
  });
}

export const useDrills = () => useStored(DRILLS, EMPTY_DRILLS);

/** Records one run through an opening line of `plies` moves; a run with no wrong move counts as clean. */
export function recordDrill(key: string, clean: boolean, plies: number) {
  const all = get(DRILLS, EMPTY_DRILLS);
  const d = all[key] ?? { runs: 0, clean: 0 };
  set(DRILLS, { ...all, [key]: { runs: d.runs + 1, clean: d.clean + (clean ? 1 : 0), plies: clean ? plies : d.plies } });
}

const EMPTY_LESSONS: LessonProgress = {};
export const useOpeningProgress = () => useStored(OPENING_LESSONS, EMPTY_LESSONS);

/** A step of an opening lesson was finished; `at` is the latest time, so the newest lesson is known. */
export function recordOpeningStep(id: string, step: string) {
  const all = get(OPENING_LESSONS, EMPTY_LESSONS);
  set(OPENING_LESSONS, { ...all, [id]: { ...all[id], [step]: Date.now() } });
}

export const getTraps = () => get(TRAP_PROGRESS, EMPTY_TRAPS);
export const useTraps = () => useStored(TRAP_PROGRESS, EMPTY_TRAPS);

/** Records a finished trap. A later, better result replaces an earlier one; a worse one never does. */
export function recordTrap(id: string, outcome: 'first-try' | 'solved' | 'revealed') {
  const all = getTraps();
  const was = all[id];
  const found = outcome !== 'revealed';
  const firstTry = outcome === 'first-try';
  if (was && (was.firstTry || (was.found && !firstTry) || (!was.found && !found))) return;
  set(TRAP_PROGRESS, { ...all, [id]: { found, firstTry, at: Date.now() } });
}

/**
 * The Start here path: lessons finished (with the fewest moves, for "take all the pawns" tasks) and
 * the beginners' puzzle sets, kept apart from the practice themes.
 */
export type BasicsStats = {
  lessons: Record<string, { at: number; moves?: number }>;
  puzzles: Partial<Record<EasySet, { solved: string[]; firstTry: number }>>;
};
const EMPTY_BASICS: BasicsStats = { lessons: {}, puzzles: {} };

export const getBasics = () => get(BASICS, EMPTY_BASICS);
export const useBasics = () => useStored(BASICS, EMPTY_BASICS);

/** Records a finished basics lesson; for counted tasks, keeps the fewest moves. */
export function recordLesson(id: string, moves?: number) {
  const all = getBasics();
  const was = all.lessons[id];
  const best = moves === undefined ? was?.moves : Math.min(moves, was?.moves ?? Infinity);
  set(BASICS, { ...all, lessons: { ...all.lessons, [id]: { at: was?.at ?? Date.now(), moves: best } } });
}

/** Records a solved puzzle from a beginners' set once. */
export function recordEasy(setId: EasySet, id: string, firstTry: boolean) {
  const all = getBasics();
  const t = all.puzzles[setId] ?? { solved: [], firstTry: 0 };
  if (t.solved.includes(id)) return;
  set(BASICS, { ...all, puzzles: { ...all.puzzles, [setId]: { solved: [...t.solved, id], firstTry: t.firstTry + (firstTry ? 1 : 0) } } });
}
