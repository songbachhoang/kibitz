// Games you play in the app: against a bot, from the start or from any position in a lesson, puzzle or
// review. A game is its start position and its moves; everything else is worked out from those. A
// finished one becomes a game like any other, so it gets the same review.
import { Chess } from "chess.js";
import { getBot, type Bot } from "./bots";
import { is960 } from "./chess960";
import { START_FEN } from "./openings";
import { pliesBefore } from "./pgn";
import type { GameMeta, Side } from "./types";

/** Where a game was started from, to say so on its screen and to keep what the lesson taught in view. */
export type PlayFrom = {
  /** "Italian Game", "Fork puzzle". */
  title: string;
  /** What to aim for: a lesson's plan. */
  plan?: string;
};

export type PlayGame = {
  id: string;
  /** Bot id (see BOTS). */
  bot: string;
  side: Side;
  start: string;
  /** Moves from `start` (UCI). */
  moves: string[];
  /** How many of them were on the board when you took over (an opening's lesson moves). */
  given: number;
  from?: PlayFrom;
  /** Times you took a move back or asked for a hint. */
  undos: number;
  hints: number;
  resigned?: boolean;
  startedAt: number;
  playedAt: number;
};

export function newGame(args: { bot: string; side: Side; start?: string; moves?: string[]; from?: PlayFrom }, now: number): PlayGame {
  const moves = args.moves ?? [];
  return {
    id: `play-${now.toString(36)}`,
    bot: args.bot,
    side: args.side,
    start: args.start ?? START_FEN,
    moves,
    given: moves.length,
    ...(args.from && { from: args.from }),
    undos: 0,
    hints: 0,
    startedAt: now,
    playedAt: now,
  };
}

/** The game on a board, with its moves played. */
export function boardOf(g: Pick<PlayGame, "start" | "moves">): Chess {
  const c = new Chess(g.start);
  for (const u of g.moves) c.move(u);
  return c;
}

export type Ending = { result: "1-0" | "0-1" | "1/2-1/2"; outcome: "won" | "lost" | "drew"; title: string; detail: string };

const botOf = (g: Pick<PlayGame, "bot">): Bot => getBot(g.bot) ?? getBot("full")!;

/** How the game ended, or undefined while it's going on. */
export function ending(g: PlayGame, c = boardOf(g)): Ending | undefined {
  const other = g.side === "w" ? "b" : "w";
  const win = (s: Side) => (s === "w" ? "1-0" : "0-1") as Ending["result"];
  if (c.isCheckmate()) {
    const winner = c.turn() === "w" ? "b" : "w";
    return winner === g.side
      ? { result: win(winner), outcome: "won", title: "You won", detail: `Checkmate against ${botOf(g).name}.` }
      : { result: win(winner), outcome: "lost", title: `${botOf(g).name} won`, detail: "Checkmate." };
  }
  if (g.resigned) return { result: win(other), outcome: "lost", title: `${botOf(g).name} won`, detail: "You resigned." };
  const drew = (detail: string): Ending => ({ result: "1/2-1/2", outcome: "drew", title: "A draw", detail });
  if (c.isStalemate()) return drew(`Stalemate: ${c.turn() === g.side ? "you have" : "the bot has"} no legal move and ${c.turn() === g.side ? "you’re" : "it’s"} not in check.`);
  if (c.isInsufficientMaterial()) return drew("Neither side has enough pieces left to checkmate.");
  if (c.isThreefoldRepetition()) return drew("The same position came up three times.");
  if (c.isDrawByFiftyMoves()) return drew("Fifty moves each without a capture or a pawn move.");
  return undefined;
}

const mover = (g: Pick<PlayGame, "start">, i: number): Side => ((pliesBefore(g.start) + i) % 2 === 0 ? "w" : "b");
/** Whose move it is. */
export const toMove = (g: PlayGame): Side => mover(g, g.moves.length);
/** The number of the move about to be played. */
export const moveNumber = (g: PlayGame) => Math.floor((pliesBefore(g.start) + g.moves.length) / 2) + 1;

/** Moves you've made yourself, not counting the ones on the board when you took over. */
export function yourMoves(g: PlayGame) {
  return g.moves.filter((_, i) => i >= g.given && mover(g, i) === g.side).length;
}

/** Below this many moves of yours there's nothing to review: the game isn't kept. */
const WORTH_KEEPING = 3;
export const worthKeeping = (g: PlayGame) => yourMoves(g) >= WORTH_KEEPING;

/** The game after taking back your last move, and the bot's answer to it. The same game when you have none. */
export function takeBack(g: PlayGame): PlayGame {
  let n = g.moves.length;
  while (n > g.given && mover(g, n - 1) !== g.side) n--;
  if (n <= g.given) return g;
  return { ...g, moves: g.moves.slice(0, n - 1), undos: g.undos + 1, resigned: undefined };
}

/** "Practice: 2 moves taken back, 1 hint". Undefined when you had no help. */
export function helpUsed(g: Pick<PlayGame, "undos" | "hints">): string | undefined {
  const parts = [g.undos && `${g.undos} ${g.undos === 1 ? "move" : "moves"} taken back`, g.hints && `${g.hints} ${g.hints === 1 ? "hint" : "hints"}`].filter(Boolean);
  return parts.length ? parts.join(", ") : undefined;
}

const pgnDate = (t: number) => {
  const d = new Date(t);
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join(".");
};

/** A finished game as a saved one, ready for a review. */
export function toMeta(g: PlayGame, end = ending(g)): GameMeta {
  const b = botOf(g);
  const c = new Chess(g.start); // sets the SetUp and FEN headers itself when it isn't the usual start
  const white = g.side === "w" ? "You" : b.name;
  const black = g.side === "b" ? "You" : b.name;
  const result = end?.result ?? "*";
  for (const [k, v] of [["Event", "Matewise practice"], ["Site", "Matewise"], ["Date", pgnDate(g.startedAt)], ["White", white], ["Black", black], ["Result", result]]) c.setHeader(k, v);
  if (is960(g.start)) c.setHeader("Variant", "Chess960");
  for (const u of g.moves) c.move(u);
  return { id: g.id, source: "matewise", pgn: c.pgn(), white, black, result, endTime: g.playedAt, you: g.side, from: g.from?.title, help: helpUsed(g), ...(is960(g.start) && { variant: "chess960" as const }) };
}
