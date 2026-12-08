// "Your pattern": the theme that keeps costing you, across the games you've made lessons from.
import type { Lesson } from "./lesson";
import { bookSummary, type BookSummary } from "./opening-trainer";
import type { Theme } from "./positional";
import type { Review, Side } from "./types";

export type GameSummary = {
  gameId: string;
  /** When the game was played (ms). */
  endTime: number;
  side: Side;
  title: string;
  /** Your inaccuracies, mistakes and blunders: their theme and the winning chances they cost. */
  slips: { theme: Theme; loss: number }[];
  /** Where the game left the opening book, for the opening trainer. Missing on summaries saved before slice 4b. */
  book?: BookSummary;
};

export function summarize(gameId: string, endTime: number, lesson: Lesson, review?: Pick<Review, "bookPlies" | "opening" | "moves">): GameSummary {
  const s: GameSummary = { gameId, endTime, side: lesson.side, title: lesson.title, slips: lesson.slips.map(({ theme, loss }) => ({ theme, loss })) };
  // No book moves means the game didn't start from the initial position: nothing to say about its opening.
  return review?.bookPlies ? { ...s, book: bookSummary(review) } : s;
}

/** Adds or replaces this game's summary (one per game, from the side last chosen). */
export function upsertSummary(list: GameSummary[], s: GameSummary) {
  return [s, ...list.filter((g) => g.gameId !== s.gameId)];
}

export const PATTERN_MIN_GAMES = 3;
const LAST = 10;

export type Pattern =
  | { ready: false; need: number }
  | { ready: true; theme: Theme; games: number; of: number; slips: number; loss: number }
  | { ready: true; theme: null; of: number };

/**
 * Across your last 10 lesson games: the theme that cost the most winning chances, if it showed up in
 * at least two games. One bad game isn't a pattern.
 */
export function findPattern(list: GameSummary[]): Pattern {
  if (list.length < PATTERN_MIN_GAMES) return { ready: false, need: PATTERN_MIN_GAMES - list.length };
  const recent = [...list].sort((a, b) => b.endTime - a.endTime).slice(0, LAST);
  const by = new Map<Theme, { games: number; slips: number; loss: number }>();
  for (const g of recent) {
    const seen = new Set<Theme>();
    for (const s of g.slips) {
      const t = by.get(s.theme) ?? { games: 0, slips: 0, loss: 0 };
      t.slips += 1;
      t.loss += s.loss;
      if (!seen.has(s.theme)) t.games += 1;
      seen.add(s.theme);
      by.set(s.theme, t);
    }
  }
  const top = [...by].filter(([, t]) => t.games >= 2).sort((a, b) => b[1].loss - a[1].loss)[0];
  if (!top) return { ready: true, theme: null, of: recent.length };
  return { ready: true, theme: top[0], of: recent.length, ...top[1], loss: Math.round(top[1].loss) };
}
