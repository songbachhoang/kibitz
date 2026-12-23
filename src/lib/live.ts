// Live analysis as text: what the engine sees now, in White's terms and chess notation.
import { playLine } from "./analysis";
import { pliesBefore } from "./pgn";
import { numberedFrom } from "./traps";
import type { Side } from "./types";
import type { EngineLine } from "./uci";

type Score = Pick<EngineLine, "cp" | "mate">;

/** The engine scores for the side to move; boards and players read scores from White's side. */
export const forWhite = (s: Score, turn: Side): Score =>
  turn === "w" ? { cp: s.cp, mate: s.mate } : { cp: s.cp === undefined ? undefined : -s.cp || 0, mate: s.mate === undefined ? undefined : -s.mate };

/** "+0.3", "−1.2", "0.0", "M5", "−M2", from White's side. */
export function scoreText({ cp = 0, mate }: Score) {
  if (mate !== undefined) return `${mate < 0 ? "−" : ""}M${Math.abs(mate)}`;
  const n = Math.abs(cp / 100).toFixed(1);
  return n === "0.0" ? n : `${cp > 0 ? "+" : "−"}${n}`;
}

/** An engine line in notation: "5.d4 exd4 6.cxd4 Bb4+". */
export const lineText = (fen: string, pv: string[], max = 8) =>
  numberedFrom(
    pliesBefore(fen) + 1,
    playLine(fen, pv, max).map((m) => m.san),
  );
