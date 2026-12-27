// Blunder check: two moves in a position from a real game, and one of them loses something. The other
// is the move that was better. It trains the look before you let go of the piece, which is where most
// games under 1500 are decided. Nothing is claimed that the engine's line doesn't show.
import type { Move } from "chess.js";
import starter from "./blunder-check.generated.json";
import { forSide, playLine } from "./analysis";
import { castled960 } from "./chess960";
import { payoff } from "./explain";
import type { Level } from "./levels";
import { plainNote } from "./plain";
import type { Review, Side } from "./types";

export type Check = {
  id: string;
  fen: string;
  /** The move that keeps everything, and the one that doesn't (UCI). */
  safe: string;
  bad: string;
  /** What follows the bad move, up to where it's lost. */
  line: string[];
  /** What goes wrong, with moves, and in words for a player just starting. */
  why: string;
  plain: string;
  /** Lost right away (the next move mates, or takes and wins out of the trade), or a few moves on. */
  now: boolean;
  /** How hard the punishment is to see, for the starter set (the puzzle's Lichess rating). */
  rating?: number;
};

/** In pawns: a bishop given for a pawn counts, a pawn alone doesn't. */
const LOSS = 2;
const PIECE = 3;
const MATE = 3;
/** Half-moves: a loss further off than this isn't what a look before you move is for. */
const FAR = 5;
export const CHECK_ROUND = 10;

const uci = (m: Move) => m.from + m.to + (m.promotion ?? "");

/** The positions of one reviewed game where a side blundered and the better move loses nothing. */
export function checksFrom(review: Pick<Review, "moves" | "evals">, id: string, side?: Side): Check[] {
  const out: Check[] = [];
  for (const m of review.moves) {
    if (m.cls !== "mistake" && m.cls !== "blunder") continue;
    const before = review.evals[m.ply - 1];
    const after = review.evals[m.ply];
    if (!before?.best || !after || !m.problem) continue;
    const move = playLine(before.fen, [m.uci], 1)[0];
    const best = playLine(before.fen, before.pv, 12);
    const reply = playLine(after.fen, after.pv, 12);
    if (!move || !best[0] || !reply[0] || best[0].lan === move.lan || (side && move.color !== side)) continue;
    // The board plays an ordinary castle only.
    if (castled960(move) || castled960(best[0]) || reply.some(castled960)) continue;
    const sign = move.color === "w" ? 1 : -1;
    const mate = after.mate !== undefined && after.mate * sign < 0 && Math.abs(after.mate) <= MATE ? 2 * Math.abs(after.mate) - 1 : 0;
    const lost = payoff(before.fen, [move, ...reply], move.color, -1, 1);
    if (!(mate && reply.length >= mate) && (!lost || lost.balance > -LOSS)) continue;
    // The other move has to be safe for real: no material gone, no mate, and not lost anyway.
    if (payoff(before.fen, best, move.color, -1) || (before.mate !== undefined && before.mate * sign < 0) || forSide(before, move.color) < 20) continue;
    // When the other move mates or simply wins a piece, the question answers itself: that's a puzzle.
    if ((before.mate ?? 0) * sign > 0 || (payoff(before.fen, best, move.color, 1)?.balance ?? 0) >= PIECE) continue;
    const line = mate ? reply.slice(0, mate) : reply.slice(0, lost!.moves.length - 1);
    if (line.length > FAR) continue;
    out.push({
      id: `${id}:${m.ply}`,
      fen: before.fen,
      safe: uci(best[0]),
      bad: uci(move),
      line: line.map(uci),
      why: m.problem,
      plain: plainNote({ move, before, after, winBefore: m.winBefore, winAfter: m.winAfter }).problem,
      now: line.length === 1 || (!mate && !!line[0].captured && line.length <= 3),
    });
  }
  return out;
}

/** From rated games on Lichess (its puzzles, CC0: each starts with a real blunder), easiest first. */
export const STARTER = starter as Check[];

export type CheckLog = Record<string, { right: boolean; at: number }>;
const DAY = 86_400_000;

/**
 * A round: your own games first, then the starter set, each new one before a repeat. One you missed
 * comes back from the next day on. Players just starting get the ones that are lost on the next move.
 */
export function checkRound(mine: Check[], log: CheckLog, level: Level, now: number, size = CHECK_ROUND): Check[] {
  const all = [...mine, ...STARTER].filter((c) => level !== "beginner" || c.now);
  const missed = all.filter((c) => log[c.id] && !log[c.id].right && now - log[c.id].at >= DAY);
  const fresh = all.filter((c) => !log[c.id]);
  // With nothing new left, the ones you haven't seen for longest, so a round is never short.
  const old = all.filter((c) => log[c.id] && !missed.includes(c)).sort((a, b) => log[a.id].at - log[b.id].at);
  return [...missed.slice(0, 3), ...fresh, ...missed.slice(3), ...old].slice(0, size);
}

/** Whether to offer a round today: none for the last three days. Rounds played `today` don't count, so the offer stays put. */
export const checkDue = (log: CheckLog, now: number, today: (at: number) => boolean) => Object.values(log).every((c) => today(c.at) || now - c.at >= 3 * DAY);

/** Which of the two is shown first: always the same for a position, and not guessable. */
export function safeFirst(c: Pick<Check, "id" | "fen">): boolean {
  let h = 7;
  for (const ch of c.id + c.fen) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return ((h >>> 5) ^ h) % 2 === 0;
}
