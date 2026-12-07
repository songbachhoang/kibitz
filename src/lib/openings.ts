// Opening theory from Lichess's CC0 opening list (see scripts/build-openings.mjs).
import data from "./openings.generated.json";
import { positionKey } from "./position-key.mjs";

const NAMES: Record<string, string> = data.names;
const BOOK = new Set<string>([...Object.keys(NAMES), ...data.book]);

export const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

/** True if this position appears in a named opening line. */
export function isBook(fen: string) {
  return BOOK.has(positionKey(fen));
}

/**
 * How many of the game's first moves are opening theory, and the deepest named opening reached.
 * `fens` is every position of the game, starting with the initial one.
 */
export function bookPrefix(fens: string[]): { plies: number; opening?: { eco: string; name: string } } {
  if (fens[0]?.split(" ").slice(0, 4).join(" ") !== START_FEN.split(" ").slice(0, 4).join(" ")) return { plies: 0 };
  let plies = 0;
  let opening: { eco: string; name: string } | undefined;
  for (let i = 1; i < fens.length && isBook(fens[i]); i++) {
    plies = i;
    const named = NAMES[positionKey(fens[i])];
    if (named) opening = { eco: named.slice(0, 3), name: named.slice(4) };
  }
  return { plies, opening };
}
