// Puzzles to practise on: the turning points of your own games and the bundled Lichess puzzles share
// one shape, so the same board can play both. A puzzle is a line: your move, their reply, your move…
import { Chess } from "chess.js";
import type { Theme } from "./positional";
import type { TurningPoint } from "./lesson";
import { acceptsMove } from "./analysis";
import type { PositionEval } from "./types";

export type Puzzle = {
  id: string;
  /** The position to solve, solver to move. */
  fen: string;
  /** The move that led here (UCI), shown highlighted. */
  lastMove?: string;
  /** Solver's moves and the opponent's replies between them (UCI). Always ends on a solver move. */
  line: string[];
  /** Other first moves that are just as good: playing one solves the puzzle. */
  alsoFirst?: string[];
  theme?: Theme;
  rating?: number;
};

/** Lichess puzzle tags that train each lesson theme (https://lichess.org/training/themes). */
export const LICHESS_THEMES: Record<Theme, string[]> = {
  "loose-piece": ["hangingPiece", "trappedPiece"],
  fork: ["fork"],
  pin: ["pin"],
  skewer: ["skewer", "xRayAttack"],
  "back-rank": ["backRankMate"],
  "king-attack": ["kingsideAttack", "attackingF2F7", "smotheredMate"],
  "missed-tactic": ["discoveredAttack", "deflection", "attraction", "doubleCheck"],
  "bad-trade": ["capturingDefender", "intermezzo"],
  "king-safety": ["exposedKing"],
  pawns: ["advancedPawn", "promotion"],
  activity: ["quietMove", "clearance"],
  development: ["opening"],
  "endgame-king": ["pawnEndgame", "zugzwang"],
  prophylaxis: ["defensiveMove"],
};

/** What a puzzle on each theme was about, and how to spot the next one: said once it's solved. */
export const SPOT: Record<Theme, string> = {
  "loose-piece": "A loose piece: nothing protected it, or it had nowhere to go. Look for those first.",
  fork: "A fork: one move, two targets. Look for a square where your piece hits both.",
  pin: "A pin: a piece can’t leave, because of what stands behind it. Attack it again, or take what it no longer protects.",
  skewer: "Two pieces on one line. Attack through the first to reach the second.",
  "back-rank": "A back-rank mate: the king couldn’t leave the last row. Look for it whenever pawns or pieces shut him in.",
  "king-attack": "An attack on the king. Look at checks and captures near him first, even ones that cost you something.",
  "missed-tactic": "A forcing move. It opens a line for the piece behind it, or drags one of theirs to the wrong square.",
  "bad-trade": "Don’t take back at once. A move in between, or taking the piece that protects, can win more.",
  "king-safety": "An open king. With little cover around him, a check can win something elsewhere.",
  pawns: "A pawn near the last row. Before anything else, see whether it can get there.",
  activity: "Not the obvious move. One that makes room, or a quiet one, can leave them without a good answer.",
  development: "An opening trick. Look for targets every move: a piece nobody protects, or a king still in the middle.",
  "endgame-king": "An ending. Count the moves, and see who has to give way.",
  prophylaxis: "Defence. Find what they threaten first, then the move that stops it.",
};

/** What to look for in a theme's puzzles, before you try. */
export const AIM: Record<Theme, string> = {
  "loose-piece": "One of their pieces isn’t protected, or has nowhere to go. Which one?",
  fork: "One of your pieces can attack two things at once. Find the square.",
  pin: "One of their pieces is stuck in front of something bigger. Make use of it.",
  skewer: "Two of their pieces stand on one line. Attack the one in front.",
  "back-rank": "Their king has no way off the last row.",
  "king-attack": "Go for the king. Try every check first.",
  "missed-tactic": "Force them: look at your checks and captures.",
  "bad-trade": "Don’t take back at once. Is there something better in between?",
  "king-safety": "Their king has little cover. Which check wins something?",
  pawns: "A pawn is close to becoming a queen. Can it get there?",
  activity: "It isn’t the obvious move. Which of your pieces could do more?",
  development: "They’re behind in development. Look for a target.",
  "endgame-king": "Few pieces are left. Count the moves before you play.",
  prophylaxis: "They threaten something. Find it, then stop it.",
};

/** How hard a puzzle is, in a word. */
export const howHard = (rating: number) => (rating < 1000 ? "Easy" : rating < 1600 ? "Medium" : "Hard");

const play = (c: Chess, uci: string) => c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });

/** A Lichess puzzle: its FEN is before the opponent's move, the first of `moves`. */
export function fromLichess(p: { id: string; fen: string; moves: string; rating?: number; theme?: Theme }): Puzzle {
  const [setup, ...line] = p.moves.split(" ");
  const c = new Chess(p.fen);
  play(c, setup);
  return { id: `lichess:${p.id}`, fen: c.fen(), lastMove: setup, line, theme: p.theme, rating: p.rating };
}

/** A turning point from one of your games, as a one-move puzzle. */
export function fromTurningPoint(id: string, tp: TurningPoint, before: PositionEval, lastMove?: string): Puzzle | null {
  if (!tp.answer) return null;
  const second = before.second?.move;
  const alsoFirst = second && second !== tp.answer.uci && acceptsMove(before, second) ? [second] : undefined;
  return { id, fen: tp.fen, lastMove, line: [tp.answer.uci], alsoFirst, theme: tp.theme };
}

export type Verdict = { ok: false } | { ok: true; done: boolean; reply?: string };

function matesWith(fen: string, uci: string) {
  try {
    const c = new Chess(fen);
    play(c, uci);
    return c.isCheckmate();
  } catch {
    return false;
  }
}

/**
 * Judges the solver's move `uci` played from `fen`, the position at `at` (an index into `line`, always
 * a solver move). Any mate counts when the expected move mates, as on Lichess.
 */
export function judge(p: Puzzle, at: number, fen: string, uci: string): Verdict {
  const expected = p.line[at];
  if (uci === expected) {
    const done = at + 1 >= p.line.length;
    return { ok: true, done, reply: done ? undefined : p.line[at + 1] };
  }
  if (at === 0 && p.alsoFirst?.includes(uci)) return { ok: true, done: true };
  if (matesWith(fen, expected) && matesWith(fen, uci)) return { ok: true, done: true };
  return { ok: false };
}

/** Every position of the solution, for showing the answer move by move: [fen before, move] pairs. */
export function solution(p: Puzzle) {
  const c = new Chess(p.fen);
  return p.line.map((uci) => {
    const before = c.fen();
    play(c, uci);
    return { before, uci, after: c.fen() };
  });
}
