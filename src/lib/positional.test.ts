import { describe, expect, it } from "vitest";
import { compareFor, features, pieceMaterial } from "./positional";

const CASTLED = "r1bq1rk1/pppp1ppp/2n2n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 7";
const G4 = "r1bq1rk1/pppp1ppp/2n2n2/2b1p3/2B1P1P1/2NP1N2/PPP2P1P/R1BQ1RK1 b - - 0 7";

describe("features", () => {
  it("sees a castled king behind three pawns", () => {
    const f = features(CASTLED, "w");
    expect(f.castled).toBe(true);
    expect(f.shield).toBe(3);
    expect(f.openNearKing).toEqual([]);
  });

  it("counts a pushed g-pawn as a hole in the shield", () => {
    expect(features(G4, "w").shield).toBe(2);
  });

  it("finds isolated queen's pawns for both sides", () => {
    const iqp = "r1bq1rk1/pp2bppp/2n2n2/3p4/3P4/2NB1N2/PP3PPP/R1BQ1RK1 w - - 0 10";
    expect(features(iqp, "w").isolated).toEqual(["d4"]);
    expect(features(iqp, "b").isolated).toEqual(["d5"]);
  });

  it("finds a passed pawn", () => {
    expect(features("8/8/4k3/8/2P5/8/5K2/8 w - - 0 1", "w").passed).toEqual(["c4"]);
    expect(features("8/1p6/4k3/8/2P5/8/5K2/8 w - - 0 1", "w").passed).toEqual([]);
  });

  it("finds a knight outpost, and not when a pawn can still chase it", () => {
    expect(features("4k3/5ppp/3p4/3Np3/4P3/8/5PPP/4K3 w - - 0 1", "w").outposts).toEqual([{ square: "d5", piece: "n" }]);
    expect(features("4k3/2p2ppp/3p4/3Np3/4P3/8/5PPP/4K3 w - - 0 1", "w").outposts).toEqual([]);
  });

  it("finds a rook on an open file and the bishop pair", () => {
    const f = features("4k3/pp3ppp/8/8/8/8/PP3PPP/2R1KBB1 w - - 0 1", "w");
    expect(f.rookFiles).toEqual([{ square: "c1", file: "c", open: true }]);
    expect(f.bishopPair).toBe(true);
  });

  it("counts piece material", () => {
    expect(pieceMaterial("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1")).toBe(62);
  });
});

describe("compareFor", () => {
  it("explains why keeping the king's pawns home is better", () => {
    const reasons = compareFor(G4, CASTLED, "w");
    expect(reasons[0]).toMatchObject({ theme: "king-safety", text: "keeps the pawns in front of your king" });
  });

  it("explains an outpost", () => {
    const bad = "4k3/5ppp/3p4/4p3/4P3/5N2/5PPP/4K3 w - - 0 1";
    const good = "4k3/5ppp/3p4/3Np3/4P3/8/5PPP/4K3 w - - 0 1";
    expect(compareFor(bad, good, "w").map((r) => r.text)).toContain("puts your knight on d5, an outpost no pawn can chase it from");
  });

  it("gives no reason when nothing changed", () => {
    expect(compareFor(CASTLED, CASTLED, "w")).toEqual([]);
  });
});

describe("compareFor rook files", () => {
  it("says a pawn move opens the file for a rook already on it", () => {
    // White rook on e1 behind the e4 pawn; e5 and exd6 clear the e-file.
    const closed = "6k1/pp3ppp/3p4/8/4P3/8/PP3PPP/4R1K1 b - - 0 1";
    const open = "6k1/pp3ppp/8/8/8/8/PP3PPP/4R1K1 b - - 0 1";
    expect(compareFor(closed, open, "w").map((r) => r.text)).toContain("opens the e-file for your rook");
    const moved = "6k1/pp3ppp/8/8/8/8/PP3PPP/3R2K1 b - - 0 1";
    expect(compareFor(moved, open, "w").map((r) => r.text)).toContain("puts your rook on the open e-file");
  });
});

describe("compareFor castling", () => {
  const start = "r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4";
  it("says castling gets the king castled", () => {
    const castled = "r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 5 4";
    const kingWalk = "r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPPKPPP/RNBQ3R b kq - 5 4";
    expect(compareFor(kingWalk, castled, "w")[0]).toMatchObject({ text: "gets your king castled" });
    expect(compareFor(kingWalk, start, "w").map((r) => r.text)).toContain("keeps your right to castle");
  });
  it("doesn't call a castled king that stepped to h2 uncastled", () => {
    const castled = "r1bq1rk1/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N1P/PPP2PP1/RNBQ1RK1 w - - 0 7";
    const stepped = "r1bq1rk1/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N1P/PPP2PPK/RNBQ1R2 b - - 1 7";
    expect(compareFor(stepped, castled, "w").map((r) => r.text)).not.toContain("gets your king castled");
  });
});
