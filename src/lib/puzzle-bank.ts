// The bundled practice puzzles: 40 per lesson theme from the Lichess puzzle database (CC0), made by
// scripts/make-puzzles.mts.
import bank from "./puzzles.generated.json";
import type { Theme } from "./positional";
import { fromLichess, type Puzzle } from "./practice";

type Raw = { id: string; fen: string; moves: string; rating: number; theme: Theme; tags: string[] };

const raw = bank.puzzles as Raw[];

/** This theme's puzzles, easiest first. */
export function puzzlesFor(theme: Theme): Puzzle[] {
  return raw
    .filter((p) => p.theme === theme)
    .sort((a, b) => a.rating - b.rating)
    .map(fromLichess);
}

/** The easiest bundled puzzle carrying this Lichess tag, as a concept's example. */
export function exampleFor(tag: string): Puzzle | undefined {
  const p = raw.filter((r) => r.tags.includes(tag)).sort((a, b) => a.rating - b.rating)[0];
  return p && fromLichess(p);
}
