// Opening theory: Lichess's CC0 opening list names the openings and marks every position on a named
// line as book (scripts/build-openings.mjs); the opening book adds the theory past the names, counted
// from the recent games of Lichess's top players (scripts/build-opening-book.mjs).
import deep from "./opening-book.generated.json";
import data from "./openings.generated.json";
import { positionKey } from "./position-key.mjs";

const NAMES: Record<string, string> = data.names;
/** Book positions past the named lines → how many of the counted games reached them. */
const GAMES: Record<string, number> = deep.book;
/** Position → the book move the top players played most from it (SAN). */
const BEST: Record<string, string> = deep.best;
const BOOK = new Set<string>([...Object.keys(NAMES), ...data.book, ...Object.keys(GAMES)]);

export const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

/** True if this position is opening theory: on a named line, or reached by a well-played move. */
export function isBook(fen: string) {
  return BOOK.has(positionKey(fen));
}

/** The opening named after exactly this position, by its key (see position-key). */
export const openingAt = (key: string): string | undefined => NAMES[key]?.slice(4);

/** How many of the top players' games reached this position, by any move order (0 if not counted). */
export function bookGames(fen: string) {
  return GAMES[positionKey(fen)] ?? 0;
}

/** The book move the top players played most from this position, if they played one. */
export function mostPlayed(fen: string): string | undefined {
  return BEST[positionKey(fen)];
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
