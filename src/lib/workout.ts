// The mixed workout: ten positions from everything there is to practise, without picking a school first.
// Your own mistakes and opening positions go in between puzzles, and nothing says what kind of idea to
// look for, as nobody does in a game. What you miss comes round once more at the end.
import type { PracticeItem } from "./lines";
import { practicePuzzle } from "./lines";
import type { Puzzle } from "./practice";
import type { Card } from "./srs";

export type WorkoutSource =
  | { kind: "card"; id: string }
  | { kind: "line"; item: PracticeItem }
  /** A puzzle on a theme, or from one of the easy sets. */
  | { kind: "theme" | "easy"; key: string };
export type WorkoutStep = {
  id: string;
  puzzle: Puzzle;
  from: WorkoutSource;
  /** Missed earlier in this workout. */
  again?: boolean;
};

export type PuzzlePool = { kind: "theme" | "easy"; key: string; puzzles: Puzzle[] };
export type WorkoutInput = {
  /** Mistakes that are due, most overdue first. */
  cards: Card[];
  /** Opening positions to practise now. */
  lines: PracticeItem[];
  /** Puzzles not solved yet, the theme you need most first. */
  pools: PuzzlePool[];
};

export const WORKOUT = 10;
const MAX_CARDS = 4;
const MAX_LINES = 2;

/** Takes from each list in turn, so the same kind doesn't come twice in a row while there's another. */
function inTurn<T>(lists: T[][]): T[] {
  const out: T[] = [];
  for (let i = 0; lists.some((l) => i < l.length); i++) for (const l of lists) if (i < l.length) out.push(l[i]);
  return out;
}

export function buildWorkout({ cards, lines, pools }: WorkoutInput, size = WORKOUT): WorkoutStep[] {
  const line: WorkoutStep[] = lines.map((item) => ({ id: `line:${item.key}`, puzzle: practicePuzzle(item), from: { kind: "line", item } }));
  // The same opening position can be due as a mistake too: once is enough.
  const own: WorkoutStep[] = cards.filter((c) => !line.some((l) => c.id.startsWith(`${l.id}:`))).map((c) => ({ id: `card:${c.id}`, puzzle: c.puzzle, from: { kind: "card", id: c.id } }));
  // The theme you need most gets every other puzzle; the rest share what's left.
  const steps = pools.map((p) => p.puzzles.map((puzzle): WorkoutStep => ({ id: `${p.kind}:${p.key}:${puzzle.id}`, puzzle, from: { kind: p.kind, key: p.key } })));
  const seen = new Set<string>();
  const puzzles = inTurn([steps[0] ?? [], inTurn(steps.slice(1))]).filter((s) => !seen.has(s.puzzle.id) && seen.add(s.puzzle.id));

  // With few puzzles left, your own positions fill the workout.
  const c = own.slice(0, Math.max(MAX_CARDS, size - puzzles.length - Math.min(MAX_LINES, line.length)));
  const l = line.slice(0, Math.max(MAX_LINES, size - puzzles.length - c.length));
  const mine = inTurn([c, l]).slice(0, size);
  const rest = puzzles.slice(0, size - mine.length);
  return rest.length >= mine.length ? spread(rest, mine) : spread(mine, rest);
}

/** Puts the few evenly between the many, starting with one of the many. */
function spread<T>(many: T[], few: T[]): T[] {
  const out: T[] = [];
  let put = 0;
  many.forEach((m, i) => {
    out.push(m);
    while (put < few.length && (put + 1) / (few.length + 1) <= (i + 1) / many.length) out.push(few[put++]);
  });
  return out;
}

/** The step once more, for the end of the workout. Only once: after that it's been a long enough day. */
export const onceMore = (s: WorkoutStep): WorkoutStep | undefined => (s.again ? undefined : { ...s, again: true });
