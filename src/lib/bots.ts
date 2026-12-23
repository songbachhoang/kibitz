// The bots you play against, from someone who just learned the rules to full Stockfish.
//
// Stockfish can play at a chosen rating, but no lower than 1320. The easier bots look at every legal
// move only a little way ahead and pick among them: the better a move looks the likelier it is, and
// `spread` says how forgiving that choice is. Measured against each other by scripts/bot-match.mts.
import { Chess } from "chess.js";
import { is960 } from "./chess960";
import { bookGames, isBook } from "./openings";
import { pliesBefore } from "./pgn";
import type { Level, RatedLevel } from "./levels";
import type { Engine, EngineLine } from "./uci";

export type Bot = {
  id: string;
  /** "Bot 1200", "Stockfish". */
  name: string;
  /** For chips: "1200", "Full". */
  short: string;
  /** About the rating it plays at. Missing on full Stockfish. */
  rating?: number;
  who: string;
  plays: string;
  /** How it picks a move: Stockfish at a rating, or a choice among moves seen this deep. */
  how: { elo: number } | { depth: number; spread: number } | "full";
  /** How many plies of the game it may still take from the opening book. */
  book: number;
};

const bot = (rating: number, who: string, plays: string, how: Bot["how"], book: number): Bot => ({
  id: String(rating),
  name: `Bot ${rating}`,
  short: String(rating),
  rating,
  who,
  plays,
  how,
  book,
});

export const BOTS: Bot[] = [
  bot(400, "Just learned the rules", "Often leaves pieces hanging and misses simple threats.", { depth: 2, spread: 170 }, 2),
  bot(800, "Plays online now and then", "Sees one-move threats, falls for forks.", { depth: 3, spread: 135 }, 4),
  bot(1200, "Club beginner", "Develops sensibly, still drops something most games.", { depth: 3, spread: 98 }, 8),
  bot(1500, "Steady club player", "Punishes loose pieces. You need a plan.", { elo: 1500 }, 10),
  bot(1800, "Strong club player", "Few simple mistakes.", { elo: 1800 }, 12),
  bot(2100, "Expert", "Good openings and endgames.", { elo: 2100 }, 14),
  bot(2500, "Master strength", "Rarely gives you a chance.", { elo: 2500 }, 16),
  {
    id: "full",
    name: "Stockfish",
    short: "Full",
    who: "Stockfish without limits",
    plays: "Nobody beats it. Good for defending lost causes.",
    how: "full",
    book: 16,
  },
];

export const getBot = (id?: string) => BOTS.find((b) => b.id === id);

/** Lichess ratings run about 400 above Chess.com's where most players are (see RATING_CUTS). */
const LICHESS_OVER = 400;
const FOR_LEVEL: Record<Level, string> = { beginner: "400", improving: "800", club: "1500" };

/** The first bot you meet: the strongest one below your rating, so the first game is winnable. */
export function firstBot(level: Level, rated?: Pick<RatedLevel, "site" | "rating">): Bot {
  if (!rated) return getBot(FOR_LEVEL[level])!;
  const r = rated.rating - (rated.site === "lichess" ? LICHESS_OVER : 0);
  return BOTS.filter((b) => b.rating && b.rating < r).at(-1) ?? BOTS[0];
}

const MATE = 100_000;
const cpOf = (l: Pick<EngineLine, "cp" | "mate">) => (l.mate !== undefined ? (l.mate > 0 ? MATE - l.mate : -MATE - l.mate) : (l.cp ?? 0));

/**
 * A move for one of the easier bots: each line's chance falls with how much worse it looks than the
 * best. Everything past ten pawns ahead or behind looks the same, as it does to a new player.
 */
export function chooseLine(lines: EngineLine[], spread: number, random: () => number): string | undefined {
  const seen = lines.filter((l) => l.pv[0]);
  if (!seen.length) return undefined;
  const score = (l: EngineLine) => Math.max(-1000, Math.min(1000, cpOf(l)));
  const best = Math.max(...seen.map(score));
  const weights = seen.map((l) => Math.exp((score(l) - best) / spread));
  let left = random() * weights.reduce((a, b) => a + b, 0);
  for (const [i, w] of weights.entries()) {
    left -= w;
    if (left <= 0) return seen[i].pv[0];
  }
  return seen[0].pv[0];
}

/** A book move, the often-played ones more often. Undefined once the book is out of moves. */
export function bookChoice(fen: string, random: () => number): string | undefined {
  const moves = new Chess(fen)
    .moves({ verbose: true })
    .filter((m) => isBook(m.after))
    .map((m) => ({ uci: m.lan, games: bookGames(m.after) }));
  const total = moves.reduce((n, m) => n + m.games, 0);
  if (!total) return undefined; // on a named line, but nobody counted plays it
  let left = random() * total;
  for (const m of moves) {
    left -= m.games;
    if (left <= 0) return m.uci;
  }
  return moves.at(-1)!.uci;
}

/** How long a bot may think. Only full Stockfish needs it: the others stop at a small depth. */
const MOVE_MS = 400;
const FULL_DEPTH = 22;

/**
 * How deep Stockfish looks before it picks a move at a rating (its own formula, search.h): searching
 * further changes nothing, so stopping there plays the same on any phone, at once.
 */
export function eloDepth(elo: number) {
  const e = (elo - 1320) / (3190 - 1320);
  const level = Math.max(0, Math.min(19, ((37.2473 * e - 40.8525) * e + 22.2943) * e - 0.311438));
  return 2 + Math.floor(level);
}

const replay = (start: string, moves: string[]) => {
  const c = new Chess(start);
  for (const u of moves) c.move(u);
  return c;
};

export type BotGame = {
  start: string;
  /** Moves from `start` (UCI). */
  moves: string[];
  /** How many of them came from a lesson: the bot then answers its opening with a book move or two. */
  given?: number;
  /** The position now, when the caller has it already: replaying a long game takes a phone a moment. */
  board?: Chess;
  random?: () => number;
};

/** The bot's move (UCI). Undefined when the game is over. */
export async function botMove(engine: Engine, b: Bot, { start, moves, given = 0, board, random = Math.random }: BotGame): Promise<string | undefined> {
  const c = board ?? replay(start, moves);
  if (c.isGameOver()) return undefined;
  const ply = pliesBefore(start) + moves.length;
  if (!is960(start) && ply < Math.max(b.book, given && given + 3)) {
    const m = bookChoice(c.fen(), random);
    if (m) return m;
  }
  if (b.how === "full") return (await engine.analyse(start, FULL_DEPTH, MOVE_MS, { moves })).best;
  if ("elo" in b.how) return (await engine.analyse(start, eloDepth(b.how.elo), MOVE_MS, { moves, elo: b.how.elo })).best;
  const r = await engine.analyse(start, b.how.depth, MOVE_MS, { moves, multiPv: c.moves().length });
  return chooseLine(r.lines, b.how.spread, random) ?? r.best;
}
