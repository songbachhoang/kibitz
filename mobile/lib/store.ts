import { useStore } from '@/lib/use-store';
import type { BasicsStats, DrillStats, EndgameStats, PracticeStats, Progress, TrapStats } from '@lib/backup';
import type { CheckLog } from '@lib/blunder-check';
import type { EasySet } from '@lib/easy-sets';
import type { GameSummary } from '@lib/pattern';
import { nextRun, type LinePick, type LinePicks, type LineRuns } from '@lib/lines';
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
const LINES = 'matewise:line-picks';
const LINE_RUNS = 'matewise:line-runs';
const CHECKS = 'matewise:blunder-check';

export type { BasicsStats, DrillStats, EndgameStats, PracticeStats, TrapStats };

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

/** All of it, for a backup. */
export const getProgress = (): Progress => ({
  deck: getDeck(),
  lessonGames: getGames(),
  practice: getPractice(),
  endgames: get(ENDGAMES, EMPTY_ENDGAMES),
  drills: get(DRILLS, EMPTY_DRILLS),
  traps: getTraps(),
  basics: getBasics(),
  openings: get(OPENING_LESSONS, EMPTY_LESSONS),
  lines: getLinePicks(),
  lineRuns: getLineRuns(),
  checks: getChecks(),
});

/** Puts a restored backup in place. Not training done today, so the streak doesn't move. */
export function setProgress(p: Progress) {
  const all: [string, unknown][] = [
    [DECK, p.deck],
    [GAMES, p.lessonGames],
    [PRACTICE, p.practice],
    [ENDGAMES, p.endgames],
    [DRILLS, p.drills],
    [TRAP_PROGRESS, p.traps],
    [BASICS, p.basics],
    [OPENING_LESSONS, p.openings],
    [LINES, p.lines],
    [LINE_RUNS, p.lineRuns],
    [CHECKS, p.checks],
  ];
  for (const [key, value] of all) {
    Storage.setItemSync(key, JSON.stringify(value));
    cache.set(key, value);
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

function useStored<T>(key: string, fallback: T): T {
  return useStore(subscribe, () => get(key, fallback));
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

const EMPTY_PICKS: LinePicks = {};
export const getLinePicks = () => get(LINES, EMPTY_PICKS);
export const useLinePicks = () => useStored(LINES, EMPTY_PICKS);

/** The move you settled on in a position of your openings. Cards for another move there go. */
export function pickLine(key: string, pick: LinePick) {
  set(LINES, { ...getLinePicks(), [key]: pick });
  const { [key]: _run, ...runs } = getLineRuns();
  set(LINE_RUNS, runs);
  const deck = getDeck().filter((c) => !c.id.startsWith(`line:${key}:`));
  if (deck.length < getDeck().length) setDeck(deck);
}

const EMPTY_RUNS: LineRuns = {};
export const getLineRuns = () => get(LINE_RUNS, EMPTY_RUNS);
export const useLineRuns = () => useStored(LINE_RUNS, EMPTY_RUNS);

/** Records one position of your openings practised. */
export function recordLineRun(key: string, right: boolean) {
  const all = getLineRuns();
  set(LINE_RUNS, { ...all, [key]: nextRun(all[key], right, Date.now()) });
}

const EMPTY_CHECKS: CheckLog = {};
export const getChecks = () => get(CHECKS, EMPTY_CHECKS);
export const useChecks = () => useStored(CHECKS, EMPTY_CHECKS);

/** Records one position of Blunder check. */
export const recordCheck = (id: string, right: boolean) => set(CHECKS, { ...getChecks(), [id]: { right, at: Date.now() } });
