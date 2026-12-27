import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";
import { playLine } from "./analysis";
import { EASY_SETS, easyPuzzles, type EasySet } from "./easy-sets";
import { LICHESS_THEMES } from "./practice";
import type { Theme } from "./positional";
import { puzzlesFor } from "./puzzle-bank";
import { puzzleNote, whyMate } from "./puzzle-notes";

const note = (fen: string, line: string, beginner = false) => puzzleNote({ fen, line: line.split(" ") }, beginner);

describe("mates", () => {
  it("says who protects the piece that mates, and what blocks the king", () => {
    expect(note("r4rk1/pp1qbppp/2ppb3/8/2PQn3/1P4P1/PB2PPBP/R4RK1 w - - 0 1", "d4g7", true)).toBe(
      "Taking on g7 with the queen is checkmate. Their king can't take the queen, because the bishop on b2 protects it. Its own pieces block the other ways out.",
    );
  });
  it("says it when the king is shut in, and when the queen does it alone", () => {
    expect(note("6rk/6pp/7N/8/8/8/8/K7 w - - 0 1", "h6f7")).toMatch(/shut in by its own pieces/);
    expect(note("k7/8/1K6/8/8/8/8/7Q w - - 0 1", "h1h8")).toBe("1.Qh8 is checkmate. The king on b6 covers a7 and b7.");
  });
  it("tells what was given up, and when there was no choice", () => {
    expect(note("6k1/pp3ppp/2p3rq/3p4/1P1P1RQ1/P3rnP1/1B4K1/5R2 w - - 0 1", "g4c8 e3e8 c8e8")).toMatch(/^1\.Qc8 leaves them only one legal move\. Then 2\.Qxe8 is checkmate\./);
    expect(note("r4r1k/pbq1n1bp/1p4p1/2p5/1P2p1N1/1BP2PP1/P4KP1/RN2Q2R w - - 0 23", "h1h7 h8h7 e1h1 g7h6 h1h6")).toMatch(/^23\.Rxh7 gives up the rook, and they have to take it\. Then it ends with checkmate: 25\.Qxh6\./);
  });
});

describe("winning something", () => {
  it("a fork, and what it wins", () => {
    expect(note("7k/3R2b1/1q2B1pp/4p1N1/3p4/3Pn1P1/4QK1P/r7 w - - 0 29", "d7d8 b6d8 g5f7 h8h7 f7d8")).toMatch(/Nf7 attacks the king and the queen at once\. They can only save one, and you take the queen\./);
  });
  it("a piece nothing protected", () => {
    expect(note("4k3/8/8/3n4/8/8/3Q4/4K3 w - - 0 1", "d2d5")).toBe("Nothing protected the knight on d5, so you can simply take it.");
  });
  it("a line opened, a guard taken, a guard pulled away", () => {
    expect(note("8/p7/1p5P/5p1k/P4B2/2K3P1/1P5r/8 w - - 0 65", "g3g4 f5g4 f4h2")).toMatch(/opens the line of your bishop on f4 to the rook on h2, with check/);
    expect(note("r3b1k1/6pp/p2qpr2/1p1p1p2/3PnQ2/2PB2N1/PP3PPP/2R1R1K1 w - - 0 20", "e1e4 f5e4 f4d6")).toMatch(/takes the knight that protected the queen on d6/);
    expect(note("6rk/1p2qp2/4pn2/6R1/3Q4/3P2P1/2r2P1P/6K1 w - - 0 31", "d4h4 f6h7 g5g8 h8g8 h4e7")).toMatch(/pulls their knight away from protecting the rook on g8/);
  });
  it("doesn't call taking back a free piece", () => {
    expect(note("r2k2nQ/1p2kpQ1/p1B1br1p/1p1P4/P6q/2P5/5PPP/R4RK1 w - - 0 1".replace("r2k2nQ/1p2kpQ1", "1r6/2p2kpQ").replace(" w ", " b "), "e6f5 h7f5 f6f5")).toBe("When the captures are over, you've won their queen for a bishop.");
  });
  it("doesn't count short when the puzzle stops at the winning capture", () => {
    expect(note("6k1/1p3pp1/2p1p1Bp/2Pp4/1P1P3P/4PRP1/r2n2PK/4Q3 b - - 0 24", "d2f3 h2h3 f3e1")).not.toMatch(/In the end/);
  });
});

describe("every bundled puzzle", () => {
  const all = [...(Object.keys(LICHESS_THEMES) as Theme[]).flatMap((t) => puzzlesFor(t)), ...(Object.keys(EASY_SETS) as EasySet[]).flatMap((s) => easyPuzzles(s))];
  it("mostly has a note of its own, in both wordings", () => {
    const with_ = all.filter((p) => puzzleNote(p) && puzzleNote(p, true));
    expect(with_.length / all.length).toBeGreaterThan(0.8);
    for (const p of with_) for (const b of [true, false]) expect(puzzleNote(p, b)).toMatch(/^[A-Z0-9].*\.$/);
    for (const p of all) expect(puzzleNote(p, true) ?? "").not.toMatch(/undefined|\d\.\S|…/);
  });
  it("names only pieces that stand where it says when it's mate", () => {
    const words = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
    for (const p of all) {
      const last = playLine(p.fen, p.line, 20).at(-1)!;
      if (!last.san.endsWith("#")) continue;
      const c = new Chess(last.after);
      for (const [, piece, sq] of whyMate(last).matchAll(/the (pawn|knight|bishop|rook|queen|king) on ([a-h][1-8])/gi)) expect(words[c.get(sq as never)!.type], p.id).toBe(piece);
    }
  });
});
