import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import { buildMoves, classify, NOTES_VERSION, refreshNotes } from "./analysis";
import { formatLine, mateInTwo } from "./explain";
import { parseGame } from "./pgn";
import fixtures from "./__fixtures__/reviews.json";
import type { MoveReview, Review } from "./types";

// Reviews made with Stockfish 19 at the phone's depths, with the threat searches for flagged moves
// (scripts/make-review-fixtures.mts --threats).
const games = fixtures as unknown as Record<string, { pgn: string; review: Review }>;
const notes = (name: string) => {
  const { pgn, review } = games[name];
  return buildMoves(parseGame(pgn).moves, review.evals, review.bookPlies ?? 0, review.threats);
};
const at = (name: string, ply: number) => notes(name)[ply - 1];
const flagged = (ms: MoveReview[]) => ms.filter((m) => m.cls === "inaccuracy" || m.cls === "mistake" || m.cls === "blunder");

describe("move notes", () => {
  it("never just restates the move or leads with the win-% drop", () => {
    for (const name of Object.keys(games)) {
      for (const m of flagged(notes(name))) {
        expect(m.explanation, `${name} ${m.san}`).toBeTruthy();
        expect(m.explanation).not.toMatch(/puts your \w+ on [a-h][1-8]\.|pushes the pawn to|develops your \w+\.|Your winning chances drop/);
        expect(m.problem, `${name} ${m.san}`).toBeTruthy();
      }
    }
  });

  it("names the threat a move ignored, and plays it out to what it wins", () => {
    // 17.c3 chases the knight while Black's h-pawn is already hitting g2.
    const c3 = at("club", 33);
    expect(c3.san).toBe("c3");
    expect(c3.explanation).toContain("Black was already threatening 17…hxg2. 17.c3 doesn't deal with it");
    expect(c3.explanation).toContain("you've given your rook for a knight");
    // Blackburne: 5.Nxf7 leaves g2 hanging; the theme is the loose pawn, not just "look for threats".
    const nxf7 = at("blackburne", 9);
    expect(nxf7.explanation).toContain("Black was already threatening 5…Qxg2");
    expect(nxf7.explanation).toContain("you lose your bishop");
    expect(nxf7.theme).toBe("loose-piece");
  });

  it("explains a trap: the capture that walks into mate, and the move that stops it", () => {
    const g6 = at("legal", 8);
    expect(g6.explanation).toContain("If you take the queen (5…Bxd1), 6.Bxf7+ Ke7 7.Nd5 is mate.");
    expect(g6.explanation).toContain("White was already threatening 5.Nxe5.");
    expect(g6.explanation).toContain("4…Nf6 was better: the knight covers g4 and d5, so none of that works.");
    const bxd1 = at("legal", 10);
    expect(bxd1.explanation).toBe("This allows mate in 2: 6.Bxf7+ Ke7 7.Nd5#. 5…dxe5 was much better: it takes the knight, and there's no mate.");
  });

  it("says what a missed win wins, with the line", () => {
    const rxh2 = at("club", 36);
    expect(rxh2.problem).toBe("Taking on h2 looked free, but the king on g2 defends it: after 19.Kxh2, you've given your rook for a bishop.");
    expect(rxh2.explanation).toBe(`${rxh2.problem} 18…Qh4 was much better: it wins White's queen for a knight (19.Rh1 Qh3+ 20.Kg1 Nf3+ 21.Qxf3 Qxf3).`);
  });

  it("names a fork, and the move that steps out of it", () => {
    const bxd5 = at("hikaru", 84);
    expect(bxd5.explanation).toMatch(/^43\.Nb5\+ forks your king and your rook: after 43…K\w+ 44\.Nxa3, you've given your rook for a knight\./);
    expect(bxd5.explanation).toContain("it moves your king off c7");
    expect(bxd5.theme).toBe("fork");
  });

  it("calls a defended capture what it is", () => {
    const qxg4 = at("club", 40);
    expect(qxg4.explanation).toMatch(/^Taking on g4 looked free, but the queen on d1 defends it: after 21\.Qxg4, you've given your queen for a pawn\./);
  });

  it("keeps the short note (for beginners) free of engine lines when nothing went wrong to name", () => {
    const quiet = flagged(notes("club")).find((m) => m.explanation!.startsWith("A small slip"))!;
    expect(quiet.explanation).toMatch(/\(then .+\)\.$/);
    expect(quiet.problem).toMatch(/^A small slip\. Stockfish prefers \S+\.$/);
  });

  it("says less when no reason checks out, and shows the line", () => {
    const quiet = flagged(notes("hikaru")).find((m) => m.explanation!.includes("Stockfish prefers"));
    expect(quiet?.explanation).toMatch(/Stockfish prefers \d+(\.|…)\S+ \(then .+\)\.$/);
  });
});

describe("labels", () => {
  it("never flags the engine's own choice, even when its score dips between depths", () => {
    expect(classify(12, true)).toBe("best");
    expect(classify(12, false)).toBe("mistake");
  });
});

describe("refreshNotes", () => {
  it("rebuilds notes saved by an older version, and leaves current ones alone", () => {
    const { pgn, review } = games.club;
    const old: Review = { ...review, notes: undefined, moves: review.moves.map((m) => ({ ...m, explanation: "Your winning chances drop." })) };
    const fresh = refreshNotes(old, pgn);
    expect(fresh.notes).toBe(NOTES_VERSION);
    expect(fresh.moves[35].explanation).toContain("18…Qh4");
    expect(refreshNotes(fresh, pgn)).toBe(fresh);
  });
});

describe("helpers", () => {
  it("finds a mate in two by checks (Légal's mate)", () => {
    // After 4…g6 5.Nxe5 Bxd1: 6.Bxf7+ Ke7 7.Nd5#.
    const c = new Chess();
    for (const m of ["e4", "e5", "Nf3", "d6", "Bc4", "Bg4", "Nc3", "g6", "Nxe5", "Bxd1"]) c.move(m);
    expect(mateInTwo(c.fen())?.map((m) => m.san)).toEqual(["Bxf7+", "Ke7", "Nd5#"]);
    expect(mateInTwo(new Chess().fen())).toBeNull();
  });

  it("numbers a line from either side", () => {
    const c = new Chess();
    for (const m of ["e4", "e5", "Nf3"]) c.move(m);
    const moves = c.history({ verbose: true });
    expect(formatLine(moves)).toBe("1.e4 e5 2.Nf3");
    expect(formatLine(moves.slice(1))).toBe("1…e5 2.Nf3");
  });
});
