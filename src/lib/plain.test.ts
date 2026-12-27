import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";
import fixtures from "./__fixtures__/reviews.json";
import { forSide, playLine } from "./analysis";
import { getConcept } from "./concepts";
import { habitFor, plainFor, plainHint, plainNote, plainPraise, plainText, type Topic } from "./plain";
import type { PositionEval, Review } from "./types";

const games = Object.values(fixtures as unknown as Record<string, { review: Review }>).map((g) => g.review);

/** Positions from beginners' games, with the engine's lines. */
function at(fen: string, uci: string, before: Partial<PositionEval>, after: Partial<PositionEval>) {
  const move = playLine(fen, [uci], 1)[0];
  const b = { fen, pv: [], depth: 16, ...before } as PositionEval;
  const a = { fen: move.after, pv: [], depth: 16, ...after } as PositionEval;
  return { move, before: b, after: a, winBefore: forSide(b, move.color), winAfter: forSide(a, move.color) };
}

const knightToD6 = at(
  "5b1r/1pq2kpp/1p2pn2/5Np1/8/5Q1P/P4PP1/3RR1K1 w - - 7 22",
  "f5d6",
  { cp: 811, pv: ["f5d4", "c7f4", "f3b7", "f8e7", "d4e6"] },
  { cp: -590, pv: ["f8d6", "f3e3", "h8e8"] },
);

describe("plainNote", () => {
  it("says a piece went to a square where it can be taken", () => {
    const n = plainNote(knightToD6);
    expect(n.topic).toBe("unsafe-square");
    expect(n.problem).toMatch(/^Your knight wasn't safe on d6: their bishop can take it\./);
  });

  it("turns around for the opponent's move", () => {
    expect(plainNote(knightToD6, false).problem).toMatch(/^Their knight wasn't safe on d6: your bishop can take it\./);
  });

  it("says what the better move does when nothing is lost, only about your own moves", () => {
    const quiet = at("r2q1rk1/1p4bp/p1n1pnp1/2ppp1B1/4P1NP/2PP4/PP3PP1/RN1Q1RK1 w - - 0 13", "e4d5", { cp: 40, pv: ["b1d2", "d8e8", "g5f6", "g7f6"] }, { cp: -30, pv: ["e6d5", "d1e2", "d8d6", "b1d2"] });
    expect(plainNote(quiet)).toMatchObject({ topic: "quiet", problem: "Nothing is lost right away, but there was a stronger move.", missed: "The better move guards your pawn on e4." });
    expect(plainNote(quiet, false).missed).toBe("");
  });

  it("says a piece was already attacked and the move left it there", () => {
    const n = plainNote(
      at("r2qkb1r/1pp4p/p2p2p1/n2p4/4p3/3B1Q2/PPPP1PPP/R1B1K2R w KQkq - 0 13", "e1g1", { cp: -159, pv: ["f3e3", "f8g7"] }, { cp: -993, pv: ["e4f3", "b2b4", "a5c6"] }),
    );
    expect(n).toMatchObject({ topic: "left-hanging", problem: "Your queen on f3 was already under attack, and this move doesn't save it: their pawn takes it." });
  });

  it("names both pieces a fork hits, and what it costs", () => {
    const n = plainNote(
      at(
        "r1bqkb1r/pppp1ppp/5n2/1B2p3/1n2P3/5N2/PPPPQPPP/RNB1K2R w KQkq - 6 5",
        "f3e5",
        { cp: 102, pv: ["d2d4", "e5d4", "e4e5"] },
        { cp: -318, pv: ["b4c2", "e1d1", "c2a1", "b5c4", "d8e7", "d2d4"] },
      ),
    );
    expect(n.topic).toBe("double-attack");
    expect(n.problem).toContain("attacks your king and your rook at the same time");
    expect(n.problem).toContain("you've lost your rook");
  });

  it("says a capture was protected, and why the trade is bad", () => {
    const n = plainNote(
      at("rn1q1rk1/pb2ppbp/1p4p1/2pp4/2PPnB2/2NB1N2/PP3PPP/R2Q1RK1 w - - 0 10", "c3e4", { cp: 18, pv: ["c3d5", "e4d6"] }, { cp: -680, pv: ["d5e4", "d3e4", "b7e4", "f1e1"] }),
    );
    expect(n.topic).toBe("bad-capture");
    expect(n.problem).toMatch(/^The knight on e4 was protected: their pawn takes your knight on e4\./);
  });

  it("says when a move allows mate, and what was there to take instead", () => {
    const n = plainNote(
      at("r2qk3/p2b3p/2pbnRQ1/6p1/P1BP4/2N5/1PP3PP/R1B3K1 b q - 0 20", "e8e7", { cp: -284, pv: ["h7g6", "c3e4"] }, { mate: 1, pv: ["g6f7"] }),
    );
    expect(n).toMatchObject({ topic: "allowed-mate", problem: "This lets them checkmate on the next move: their queen goes to f7." });
    expect(n.missed).toContain("taken the queen on g6 with your pawn");
  });

  it("points at what could be taken for free", () => {
    const n = plainNote(
      at("r2qkbnr/ppp2ppp/2n5/1B1b4/8/2Q5/PPPP1PPP/RNB1K1NR b KQkq - 1 6", "d8g5", { cp: -691, pv: ["d5g2", "g1f3", "d8d5"] }, { cp: -1, pv: ["c3g3", "g5g3", "h2g3", "d5g2", "h1h2"] }),
    );
    expect(n).toMatchObject({ topic: "missed-win", problem: "" });
    expect(plainText(n)).toMatch(/^You could have taken the pawn on g2 for free with your bishop/);
  });

  it("says a piece in front of its king can't move, not that it could", () => {
    // After 1…Kd8 2.Rd1 the queen on d6 is pinned to its king.
    const n = plainNote(at("8/3k4/3q4/8/8/8/6P1/4R1K1 b - - 0 1", "d7d8", { cp: -500, pv: ["d6d4"] }, { cp: 300, pv: ["e1d1", "d8c7", "d1d6", "c7d6"] }));
    expect(plainText(n)).toContain("your queen can't move, because your king is right behind it");
  });
});

describe("plainPraise", () => {
  it("says what a strong move did", () => {
    const m = at("rnb1kb1r/ppp2pp1/3q1n1p/4p1N1/2B5/8/PPPP1PPP/RNBQK2R w KQkq - 0 7", "g5f7", { cp: 207, pv: ["g5f7", "d6c6", "f7h8"] }, { cp: 214, pv: ["d6c6", "f7h8", "c6c4"] });
    expect(plainPraise(m, "great")).toContain("attacks their queen and their rook at the same time");
  });
});

describe("every note in the sample games", () => {
  const notes = games.flatMap((r) => r.moves.map((m) => ({ r, m, n: plainFor(r, m.ply) })).filter((x) => x.n));

  it("covers every flagged move", () => {
    const flagged = games.flatMap((r) => r.moves.filter((m) => ["inaccuracy", "mistake", "blunder", "great", "brilliant"].includes(m.cls)));
    expect(notes.length).toBe(flagged.length);
    expect(notes.length).toBeGreaterThan(20);
  });

  it("is in words: no notation, engine or percentages", () => {
    for (const { n } of notes) {
      const said = plainText(n!);
      expect(said.length).toBeGreaterThan(20);
      expect(said).not.toMatch(/\d(\.|…)[A-Za-z]|\b[KQRBN][a-h]?x?[a-h][1-8]|O-O|Stockfish|engine|%|undefined/);
    }
  });

  it("only says a piece takes something when it can", () => {
    for (const { r, m, n } of notes.filter((x) => ["unsafe-square", "left-hanging", "exposed", "bad-capture"].includes(x.n!.topic))) {
      const [, on] = / on ([a-h][1-8])/.exec(n!.problem)!;
      expect(new Chess(r.evals[m.ply].fen).moves({ verbose: true }).some((x) => x.to === on && x.captured)).toBe(true);
    }
  });
});

describe("habits and hints", () => {
  const TOPICS: Topic[] = ["missed-mate", "allowed-mate", "unsafe-square", "left-hanging", "exposed", "bad-capture", "double-attack", "missed-win", "later"];

  it("has a different one for each thing that goes wrong, with a page to read", () => {
    expect(new Set(TOPICS.map((t) => habitFor(t).habit)).size).toBe(TOPICS.length);
    expect(new Set(TOPICS.map((t) => plainHint(t))).size).toBe(TOPICS.length);
    for (const t of [...TOPICS, "quiet"] as Topic[]) expect(getConcept(habitFor(t).concept)).toBeDefined();
  });

  it("only says to look for something to take when there is", () => {
    expect(plainHint("missed-win", "Bxg2")).toMatch(/what you can take/);
    expect(plainHint("missed-win", "Bc4")).not.toMatch(/take/);
    expect(plainHint("quiet")).toBeUndefined();
  });
});
