import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import { buildMoves, classify, NOTES_VERSION, refreshNotes } from "./analysis";
import { explainMove, formatLine, mateInTwo, newQueen } from "./explain";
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
});

describe("a reason when nothing is won or lost", () => {
  /** The note for one move, from the lines the engine gave before and after it. */
  const note = (fen: string, played: string, best: string[], reply: string[], cp: [number, number]) => {
    const c = new Chess(fen);
    const uci = (sans: string[], from: string) => {
      const b = new Chess(from);
      return sans.map((san) => b.move(san).lan);
    };
    const move = c.move(played);
    const pv = uci(best, fen);
    const sign = move.color === "w" ? 1 : -1;
    const win = (x: number) => 100 / (1 + Math.exp(-0.00368208 * x * sign));
    return explainMove({
      move,
      before: { fen, cp: cp[0], best: pv[0], pv, depth: 14 },
      after: { fen: c.fen(), cp: cp[1], pv: uci(reply, c.fen()), depth: 14 },
      winBefore: win(cp[0]),
      winAfter: win(cp[1]),
    }).text;
  };

  it("says what the better move guards", () => {
    const text = note("r2q1rk1/1p4bp/p1n1pnp1/2ppp1B1/4P1NP/2PP4/PP3PP1/RN1Q1RK1 w - - 0 13", "exd5", ["Nd2", "Qe8", "Bxf6", "Bxf6"], ["exd5", "Qe2", "Qd6", "Nd2"], [40, -10]);
    expect(text).toBe("13.Nd2 was better: it guards your pawn on e4.");
  });

  it("says which attacker the better move shuts out", () => {
    const text = note("r1bqkb1r/1ppppppp/p1n2n2/6N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 3 4", "Ne5", ["e6", "d4", "d5", "exd5"], ["Bb3", "h6", "Nf3", "Nxf3+"], [10, 90]);
    expect(text).toContain("4…e6 was better: it blocks the bishop's line to your pawn on f7");
  });

  it("starts with the queen that was there to take", () => {
    const fen = "r2qkb1r/1bpp1p1p/p3p3/5P2/1p6/1B3Q2/PPPP1PPP/R1B1K2R b KQkq - 0 12";
    const text = note(fen, "exf5", ["Bxf3", "gxf3", "Qf6", "fxe6"], ["Qxb7", "Rb8", "Qxa6", "Bg7"], [-600, 400]);
    expect(text).toMatch(/^White's queen was there to take: 12…Bxf3 wins it for a bishop \(13\.gxf3\)\. .*13\.Qxb7/);
  });

  it("names the piece to take with", () => {
    const text = note("r2q1rk1/1p4bp/p1n1pnp1/2pPp1B1/6NP/2PP4/PP3PP1/RN1Q1RK1 b - - 0 13", "Qxd5", ["exd5", "Qe2", "Qd6", "Nd2"], ["Nd2", "Nxg4", "Qxg4", "b6"], [-10, 150]);
    expect(text).toMatch(/Taking on d5 with the pawn, 13…exd5, was (much )?better\.$/);
  });

  it("says what the better move threatens", () => {
    const text = note("r1b1k2r/pppp1p1p/6p1/4p3/2BbP1n1/2NP4/PPP2PPP/R1B1K2R w KQkq - 2 10", "O-O", ["Nd5", "Rb8", "Nxc7+", "Kd8", "Nb5", "Bxf2+", "Ke2"], ["c6", "Ne2", "Bc5", "h3"], [430, 100]);
    expect(text).toBe("10.Nd5 was much better: it threatens 11.Nxc7+, attacking the rook and the king at once.");
  });

  it("gives only the line when nothing checks out", () => {
    const text = note("r1bqk2r/ppp2ppp/2np1n2/8/4P3/2N4P/PPP2PP1/R1BQKB1R w KQkq - 2 9", "Bc4", ["g4", "O-O", "Bg2", "Rb8", "f4", "Nd7"], ["Be6", "Bd3", "d5", "O-O"], [145, 75]);
    expect(text).toBe("A small slip. Stockfish prefers 9.g4 (then 9…O-O 10.Bg2 Rb8 11.f4 Nd7).");
  });

  it("says a pawn becomes a queen, not what it's worth", () => {
    const text = note("8/1P6/8/8/6k1/8/7K/1r6 b - - 0 1", "Rb2+", ["Rxb7"], ["Kg1", "Kf3", "b8=Q", "Rxb8"].slice(0, 3), [0, 900]);
    expect(text).toContain("White's pawn becomes a queen");
  });

  it("doesn't call it theirs alone when both sides get a new queen, or when it's taken", () => {
    const line = (fen: string, sans: string[]) => {
      const c = new Chess(fen);
      return { balance: -1, lost: [], won: [], moves: sans.map((san) => c.move(san)) };
    };
    expect(newQueen(line("8/1P6/8/8/6k1/8/p6K/8 w - - 0 1", ["b8=Q", "a1=Q"]), "b")).toBeUndefined();
    expect(newQueen(line("r7/1P6/8/8/6k1/8/7K/8 w - - 0 1", ["b8=Q", "Rxb8"]), "b")).toBeUndefined();
    expect(newQueen(line("8/1P6/8/8/6k1/8/7K/8 w - - 0 1", ["b8=Q", "Kf3", "Qb3+"]), "b")).toBe("q");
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
