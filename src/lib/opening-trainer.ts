// The opening trainer: drill the main lines of an opening from memory, and find the places your own
// games left the book. Lines are named variations from Lichess's CC0 opening list, carried on along
// the top players' most-played moves (scripts/build-opening-lines.mjs); "book" is the same table the
// review uses (openings.ts).
import { Chess, type Move } from "chess.js";
import data from "./opening-lines.generated.json";
import { bookGames, isBook, mostPlayed } from "./openings";
import type { GameSummary } from "./pattern";
import { positionKey } from "./position-key.mjs";
import type { Puzzle } from "./practice";
import type { Card } from "./srs";
import type { Review, Side } from "./types";

export type DrillLine = {
  /** "italian:giuoco-pianissimo-canal-variation" */
  id: string;
  opening: string;
  /** The Lichess name: "Italian Game: Giuoco Pianissimo, Canal Variation". */
  name: string;
  eco: string;
  /** SAN, from the initial position. */
  moves: string[];
  /** How many of the moves the name covers; the rest is the theory past it. */
  named: number;
};

const slug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const RAW: Record<string, { name: string; eco: string; moves: string; named: number }[]> = data.lines;
const MAIN: Record<string, string> = data.main;

export const DRILL_LINES: Record<string, DrillLine[]> = Object.fromEntries(
  Object.entries(RAW).map(([opening, lines]) => [
    opening,
    lines.map((l) => ({ id: `${opening}:${slug(l.name.split(":").slice(1).join(":") || l.name)}`, opening, name: l.name, eco: l.eco, moves: l.moves.split(" "), named: l.named })),
  ])
);

export const linesFor = (openingId: string): DrillLine[] => DRILL_LINES[openingId] ?? [];

export function getLine(id: string) {
  return linesFor(id.split(":")[0]).find((l) => l.id === id);
}

/** "Giuoco Pianissimo, Canal Variation": the line's name without its opening's. */
/**
 * A line is learned after one run through all of it with no wrong move. `plies` is how long the line
 * was at its last clean run; runs saved before lines went past their names had only the named part.
 */
export function isLearned(line: DrillLine, stat?: { clean: number; plies?: number }) {
  return !!stat?.clean && (stat.plies ?? line.named) >= line.moves.length;
}

export function shortName(line: DrillLine) {
  const rest = line.name.split(": ").slice(1).join(": ");
  return rest || line.name;
}

/** "6…h6", "4.Nxe5": a move by its 0-based ply. */
export function moveLabel(ply: number, san: string) {
  const n = Math.floor(ply / 2) + 1;
  return ply % 2 === 0 ? `${n}.${san}` : `${n}…${san}`;
}

/** "3…Bd7 4.Bxd7+ Qxd7 5.c4": moves from a 0-based ply, numbered like a book. */
export function numberedFrom(ply: number, sans: string[]) {
  return sans.map((san, k) => (k === 0 || (ply + k) % 2 === 0 ? moveLabel(ply + k, san) : san)).join(" ");
}

const uciOf = (m: Move) => m.from + m.to + (m.promotion ?? "");

/**
 * A line as a puzzle for one side: you play `side`'s moves, the board plays the others. As Black the
 * board makes White's first move before you start. Always ends on one of your moves.
 */
export function drillPuzzle(line: DrillLine, side: Side): Puzzle {
  const c = new Chess();
  const ucis = line.moves.map((san) => uciOf(c.move(san)));
  const start = side === "w" ? 0 : 1;
  const c2 = new Chess();
  if (start) c2.move(line.moves[0]);
  let moves = ucis.slice(start);
  if (moves.length % 2 === 0) moves = moves.slice(0, -1); // drop the opponent's last move
  return { id: `drill:${line.id}:${side}`, fen: c2.fen(), lastMove: start ? ucis[0] : undefined, line: moves };
}

export type BookMove = { san: string; uci: string };

/**
 * The moves from this position that stay in the opening book. First the main one (the drill lines'
 * choice, else the one the top players played most from here), then by how many games reached them.
 */
export function bookMoves(fen: string): BookMove[] {
  const c = new Chess(fen);
  const out: (BookMove & { games: number })[] = [];
  for (const m of c.moves({ verbose: true })) {
    if (isBook(m.after)) out.push({ san: m.san, uci: uciOf(m), games: bookGames(m.after) });
  }
  const main = MAIN[positionKey(fen)] ?? mostPlayed(fen);
  return out
    .sort((a, b) => Number(b.san === main) - Number(a.san === main) || b.games - a.games)
    .map(({ san, uci }) => ({ san, uci }));
}

/**
 * The main line from this position, the main book move each time, until the side to move has made
 * `count` moves or the book ends. UCI; ends on a move of the side to move.
 */
export function mainLine(fen: string, count = 3): string[] {
  const c = new Chess(fen);
  const me = c.turn();
  const out: string[] = [];
  let mine = 0;
  while (mine < count) {
    const next = bookMoves(c.fen())[0];
    if (!next) break;
    c.move(next.san);
    out.push(next.uci);
    if (c.turn() !== me) mine++;
  }
  return out.length % 2 === 0 ? out.slice(0, -1) : out;
}

/** What a lesson game's summary keeps about its opening (slice 4b). */
export type BookSummary = {
  /** How many of the first moves were book. */
  plies: number;
  opening?: { eco: string; name: string };
  /** SAN: the book moves, then the first move out of the book if the game went on. */
  moves: string[];
};

export function bookSummary(review: Pick<Review, "bookPlies" | "opening" | "moves">): BookSummary {
  const plies = review.bookPlies ?? 0;
  return { plies, opening: review.opening, moves: review.moves.slice(0, plies + 1).map((m) => m.san) };
}

export type Exit = {
  /** 0-based ply of the first move out of the book. */
  ply: number;
  /** The position before it. */
  fen: string;
  /** UCI of the move that led there, if any. */
  lastMove?: string;
  /** SAN of the book moves that led there. */
  moves: string[];
  played: string;
  book: BookMove[];
};

export type ExitKind = "yours" | "theirs" | "ran-out" | "stayed";

/**
 * Who left the book in this game. "ran-out" when the book had no move left to play (the end of a
 * named line), so nobody went wrong; "stayed" when the game ended inside the book. Null for a game
 * not from the initial position, or one summed up with an older, shallower book whose "first move out
 * of the book" is book now: where it really left is past what the summary kept.
 */
export function findExit(book: BookSummary, side: Side): { kind: ExitKind; exit?: Exit } | null {
  if (book.plies === 0) return null; // not from the initial position (every first move is book)
  if (book.moves.length <= book.plies) return { kind: "stayed" };
  const c = new Chess();
  let lastMove: string | undefined;
  for (const san of book.moves.slice(0, book.plies)) lastMove = uciOf(c.move(san));
  const options = bookMoves(c.fen());
  if (!options.length) return { kind: "ran-out" };
  if (options.some((o) => o.san === book.moves[book.plies])) return null;
  if (c.turn() !== side) return { kind: "theirs" };
  return {
    kind: "yours",
    exit: { ply: book.plies, fen: c.fen(), lastMove, moves: book.moves.slice(0, book.plies), played: book.moves[book.plies], book: options },
  };
}

export type ExitGroup = {
  /** Position key of the exit position. */
  key: string;
  exit: Exit;
  /** The opening's Lichess name, from the most recent game. */
  opening?: string;
  /** Your moves here, most common first. */
  played: string[];
  games: { gameId: string; title: string; endTime: number }[];
};

export type Exits = { groups: ExitGroup[]; counts: Record<ExitKind, number>; games: number };

/** Where your lesson games left the book, grouped by position: the ones you play into most often first. */
export function yourExits(list: GameSummary[]): Exits {
  const counts: Record<ExitKind, number> = { yours: 0, theirs: 0, "ran-out": 0, stayed: 0 };
  const by = new Map<string, ExitGroup & { tally: Map<string, number> }>();
  let games = 0;
  for (const g of [...list].sort((a, b) => b.endTime - a.endTime)) {
    const found = g.book && findExit(g.book, g.side);
    if (!found) continue;
    games++;
    const { kind, exit } = found;
    counts[kind]++;
    if (!exit) continue;
    const key = positionKey(exit.fen);
    const group: ExitGroup & { tally: Map<string, number> } = by.get(key) ?? { key, exit, opening: g.book?.opening?.name, played: [], games: [], tally: new Map() };
    group.games.push({ gameId: g.gameId, title: g.title, endTime: g.endTime });
    group.tally.set(exit.played, (group.tally.get(exit.played) ?? 0) + 1);
    by.set(key, group);
  }
  const groups = [...by.values()]
    .map(({ tally, ...g }) => ({ ...g, played: [...tally].sort((a, b) => b[1] - a[1]).map(([san]) => san) }))
    .sort((a, b) => b.games.length - a.games.length || b.games[0].endTime - a.games[0].endTime);
  return { groups, counts, games };
}

/** An exit as a puzzle: any book move solves it; the main one goes on with the main line. */
export function exitPuzzle(group: ExitGroup): Puzzle {
  const { fen, lastMove, book } = group.exit;
  const line = mainLine(fen);
  const first = line[0] ?? book[0].uci;
  return {
    id: `exit:${group.key}`,
    fen,
    lastMove,
    line: line.length ? line : [first],
    alsoFirst: book.map((b) => b.uci).filter((u) => u !== first),
  };
}

/**
 * A review-deck card for a position you got wrong in a drill. Any book move solves it in review;
 * `answer` (the line's move) is the one shown.
 */
export function openingCard(args: {
  fen: string;
  lastMove?: string;
  /** The move you should have played (UCI). */
  answer: string;
  /** What you played (UCI). */
  played: string;
  /** "Italian Game" or a line's full name. */
  opening: string;
}): Pick<Card, "id" | "puzzle" | "label" | "game" | "note" | "kind"> {
  const c = new Chess(args.fen);
  const ply = (Number(args.fen.split(" ")[5]) - 1) * 2 + (c.turn() === "b" ? 1 : 0);
  const san = (uci: string) => new Chess(args.fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san;
  const answer = san(args.answer);
  const key = positionKey(args.fen);
  const alsoFirst = bookMoves(args.fen)
    .map((b) => b.uci)
    .filter((u) => u !== args.answer);
  return {
    id: `opening:${key}:${args.answer}`,
    kind: "opening",
    puzzle: { id: `opening:${key}:${args.answer}`, fen: args.fen, lastMove: args.lastMove, line: [args.answer], alsoFirst: alsoFirst.length ? alsoFirst : undefined },
    label: moveLabel(ply, san(args.played)),
    game: `Opening drill · ${args.opening}`,
    note: `The book move here is ${moveLabel(ply, answer)}.`,
  };
}
