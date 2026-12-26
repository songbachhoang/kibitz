import type { Move } from "chess.js";
import { forSide, playLine } from "./analysis";
import { pliesBefore } from "./pgn";
import { numberedFrom } from "./traps";
import type { MoveReview, Review, Side } from "./types";

// "If you play this, then that": for a flagged move, the lines that explain it, the way a coach walks
// through a moment. What the move runs into, what the better move does, and (when there was one) the
// threat it missed. Built from the engine lines already saved with the review, so it costs nothing.

export type ScenarioKind = "played" | "better" | "threat";

export type Scenario = {
  kind: ScenarioKind;
  /** Short button label: "What Qg4 runs into". */
  title: string;
  /** Position the line starts from. */
  start: string;
  /** 1-based ply number of the line's first move, for numbering. */
  fromPly: number;
  moves: Pick<Move, "san" | "from" | "to" | "promotion" | "after">[];
  /** The line as a book would print it: "22.Qg4 Nxf2 23.Kxf2 Qxe3#". */
  text: string;
  /** Where it leaves the mover, in words: "Black is winning". */
  outcome: string;
};

const LONG = 7; // plies shown for a line
const SHORT = 5;

const colorName = (s: Side) => (s === "w" ? "White" : "Black");

/** "you're winning", "Black is better": the mover's win % in words, from `you`'s point of view when given. */
export function standing(win: number, mover: Side, you?: Side) {
  const me = you === mover;
  const who = me ? "you" : colorName(mover);
  const be = me ? "you're" : `${who} is`;
  if (win >= 85) return `${be} winning`;
  if (win >= 62) return `${be} better`;
  if (win > 38) return "it's about level";
  const other = mover === "w" ? "b" : "w";
  if (you === other) return win <= 15 ? "you're winning" : "you're better";
  if (me) return win <= 15 ? "you're losing" : "you're worse";
  return `${colorName(other)} is ${win <= 15 ? "winning" : "better"}`;
}

/** How many plies to show: `max`, plus the recaptures that finish a trade it would cut in half. */
function wholeTrade(moves: Move[], max: number) {
  let n = Math.min(max, moves.length);
  while (n > 0 && n < moves.length && n < max + 3 && moves[n - 1].captured && moves[n].captured && moves[n].to === moves[n - 1].to) n++;
  return n;
}

function line(kind: ScenarioKind, title: string, start: string, fromPly: number, uci: string[], max: number, outcome: string): Scenario | undefined {
  const all = playLine(start, uci, max + 3);
  const moves = all.slice(0, wholeTrade(all, max)).map(({ san, from, to, promotion, after }) => ({ san, from, to, promotion, after }));
  if (!moves.length) return undefined;
  return { kind, title, start, fromPly, moves, text: numberedFrom(fromPly, moves.map((m) => m.san)), outcome };
}

/** The same line for a player just starting: its title without notation. `yours`: whether it's about your move. */
export const inWords = (s: Scenario, yours: boolean): Scenario => ({
  ...s,
  title: s.kind === "played" ? `What ${yours ? "your" : "their"} move runs into` : s.kind === "better" ? "What the better move does" : s.title,
});

/** The scenarios for one flagged move (inaccuracy, mistake, blunder); none for other moves. */
export function scenarios(review: Review, mr: MoveReview, you?: Side): Scenario[] {
  if (!["inaccuracy", "mistake", "blunder"].includes(mr.cls)) return [];
  const before = review.evals[mr.ply - 1];
  const after = review.evals[mr.ply];
  if (!before || !after) return [];
  const out: (Scenario | undefined)[] = [];
  const mover = mr.color;
  const from = pliesBefore(before.fen) + 1;

  // 1. What the move runs into: the move, then the engine's best play for both sides.
  out.push(line("played", `What ${mr.san} runs into`, before.fen, from, [mr.uci, ...after.pv], LONG, standing(mr.winAfter, mover, you)));

  // 2. What the better move does.
  if (mr.bestSan && mr.bestSan !== mr.san && before.pv.length)
    out.push(line("better", `What ${mr.bestSan} does`, before.fen, from, before.pv, LONG, standing(mr.winBefore, mover, you)));

  // 3. The threat it missed: the other side's best move if it were their turn, when that move would
  // have cost the mover a lot. Only worth showing when it's a real threat, not just any good move.
  const threat = review.threats?.[mr.ply];
  if (threat?.pv.length) {
    const other: Side = mover === "w" ? "b" : "w";
    const theirs = forSide(threat, other);
    const now = 100 - mr.winBefore;
    if (theirs - now >= 20)
      out.push(
        line(
          "threat",
          you === mover ? "What they were threatening" : `What ${colorName(other)} was threatening`,
          threat.fen,
          from + 1,
          threat.pv,
          SHORT,
          standing(theirs, other, you),
        ),
      );
  }
  return out.filter((s): s is Scenario => !!s);
}
