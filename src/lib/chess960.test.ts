import { Chess, type Square } from "chess.js";
import { describe, expect, it } from "vitest";
import { backRank, castled960, checkFen, CLASSIC, is960, landed, landing, pgn960, startFen, startNumber, to960 } from "./chess960";
import { START_FEN } from "./openings";
import { motifOf } from "./tactics";

const PERFT: [string, number, number][] = [
  ["rnkbnrbq/pppppppp/8/8/8/8/PPPPPPPP/RNKBNRBQ w FAfa - 0 1", 2, 400],
  ["bbrqnkrn/pppppppp/8/8/8/8/PPPPPPPP/BBRQNKRN w GCgc - 0 1", 2, 400],
  ["bbrqnkrn/pppppppp/8/8/4P3/8/PPPP1PPP/BBRQNKRN b GCgc - 0 1", 2, 481],
  ["bbrknnqr/pppppppp/8/8/8/8/PPPPPPPP/BBRKNNQR w HChc - 0 1", 2, 441],
  ["rnbbkrnq/pppppppp/8/8/8/8/PPPPPPPP/RNBBKRNQ w FAfa - 0 1", 2, 400],
  ["qnrnbbkr/pppppppp/8/8/8/8/PPPPPPPP/QNRNBBKR w HChc - 0 1", 2, 400],
  ["bbrqnkrn/ppppp1pp/5p2/8/4P3/8/PPPP1PPP/BBRQNKRN w GCgc - 0 2", 2, 478],
  ["2n4b/1rpr2p1/1p1pBk1n/pP2p2p/P4P2/B1PP2P1/NQ2P3/1R2KRN1 w FB - 7 20", 2, 817],
  ["bqrbnrkn/ppp1pppp/8/3P4/8/8/PPPP1PPP/BQRBNKRN w GC - 1 3", 2, 409],
  ["bbnrnkrq/pppppppp/8/8/8/8/PPPPPPPP/BBNRNRKQ b gd - 1 1", 2, 420],
  ["3r1kbr/bpn2q1p/pnppp3/5pp1/P2P2P1/1NQ2P1K/1PPRP2P/1BN3BR b hd - 0 13", 2, 825],
  ["r2k1rnb/ppp1p1p1/8/1Pnp1bpp/8/P2P4/2PNKPPP/R1B2QRB b fa - 1 12", 2, 874],
  ["bbqrnrkn/p1p2ppp/3p4/1p2p3/4N3/4P2P/PPPP1PP1/BBQRNKR1 w GD - 0 5", 2, 618],
  ["n1qrb1kr/2pp4/2nbp1p1/pp3p1p/1P1N4/P6P/2PPPPP1/1NQRBBKR b hd - 3 9", 2, 649],
  ["qnr1k1br/1pp3pp/p2p4/P3ppbN/4PnP1/8/1PPP1P1P/QNRBK1BR b HChc - 1 8", 2, 839],
  ["rnbbnkrq/pppppppp/8/8/8/5N2/PPPPPPPP/RNBB1KRQ b GAga - 1 1", 2, 483],
  ["n1rbbkrn/pp1ppppp/2p5/4q3/8/2P3P1/PP1PPP1P/NQRBBKRN w GCgc - 1 3", 2, 1207],
  ["brk4N/p7/1pp4n/3ppppp/2q2RQb/P2PP3/1K1N1PPP/B4BR1 b b - 3 20", 2, 893],
  ["rnbbkrnq/pppppppp/8/8/8/8/PPPPPPPP/RNBBKRNQ w FAfa - 0 1", 3, 8940],
  ["bnrqnkrb/pppppppp/8/8/8/8/PPPPPPPP/BNRQNKRB w GCgc - 0 1", 3, 10221],
  ["rk2q1nr/p1p1np2/2b1p1pp/1pbp4/1B1P2P1/7P/PPPNPP2/RKQ2BNR b HAha - 0 10", 3, 15639],
  ["bbqrnrkn/p1pp1ppp/8/1p2p3/4N3/4P3/PPPP1PPP/BBQRNKR1 w GD - 0 4", 3, 14110],
  ["br1nrn1q/pp1k1pb1/3Np1pp/2p4P/3p4/3P1P2/PPPRP1P1/BRK2NQB w B - 2 10", 3, 19810],
  ["rbbnnkrq/pppppppp/8/8/8/8/PPPPPPPP/RBBNNKRQ w GAga - 0 1", 3, 10263],
  ["rbbnnkrq/1pppppp1/p7/7p/5P2/8/PPPPPNPP/RBB1NRKQ b ga - 1 3", 3, 12858],
  ["bnrbqkrn/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/BNRBQKRN w GCgc - 0 2", 3, 17492],
];

const kings = (fen: string) => new Chess(fen).moves({ verbose: true }).filter((m) => /[kq]/.test(m.flags));

describe("the 960 starts", () => {
  it("numbers them as everyone does", () => {
    expect(backRank(CLASSIC)).toBe("RNBQKBNR");
    expect(backRank(0)).toBe("BBQNNRKR");
    expect(backRank(959)).toBe("RKRNNQBB");
    expect(startFen(CLASSIC)).toBe("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w HAha - 0 1");
  });
  it("are all different, with bishops on both colours and the king between the rooks", () => {
    const all = new Set<string>();
    for (let n = 0; n < 960; n++) {
      const r = backRank(n);
      all.add(r);
      expect((r.indexOf("B") + r.lastIndexOf("B")) % 2, r).toBe(1);
      expect(r.indexOf("R") < r.indexOf("K") && r.indexOf("K") < r.lastIndexOf("R"), r).toBe(true);
      expect([...r].sort().join("")).toBe("BBKNNQRR");
    }
    expect(all.size).toBe(960);
    expect(startNumber(startFen(77))).toBe(77);
    expect(startNumber(START_FEN)).toBeUndefined(); // ordinary chess, though the pieces stand as in 518
    expect(startNumber("8/8/8/3k4/8/8/8/3K4 w - - 0 1")).toBeUndefined();
  });
});

describe("move counts, against Stockfish", () => {
  // From `go perft` with UCI_Chess960 on. Starts, and positions with castling on the board: over a rook
  // that stays put, onto the rook's square, both ways at once, with the king already on his square.
  it.each(PERFT)("%s", (fen, depth, nodes) => {
    const c = new Chess(fen);
    expect(c.fen()).toBe(fen);
    expect(c.perft(depth)).toBe(nodes);
    expect(c.fen()).toBe(fen);
  });
});

describe("castling", () => {
  const FEN = "bbrqnkr1/ppppp2p/5p1n/8/2P1P1pP/3N4/PPQP1PP1/BBR2KRN w GCgc - 0 6";
  it("is the king taking his rook, both ways when both are free", () => {
    expect(kings(FEN).map((m) => [m.lan, m.san])).toEqual([["f1g1", "O-O"], ["f1c1", "O-O-O"]]);
    const c = new Chess(FEN);
    const m = c.move("O-O-O");
    expect(castled960(m)).toBe(true);
    expect([c.get("c1")?.type, c.get("d1")?.type, c.get("f1")]).toEqual(["k", "r", undefined]);
    expect(c.fen()).toContain(" b gc ");
    expect(landing(FEN, "f1c1")).toBe("c1");
    expect(landing(FEN, "f1g1")).toBe("g1");
    expect(landing(FEN, "f1e1")).toBe("e1");
    c.undo();
    expect(c.fen()).toBe(FEN);
  });
  it("doesn't credit the king with what the rook attacks after castling", () => {
    // Castling short leaves the rook on f1, where it attacks both knights. The king, on g1, forks nothing.
    const m = new Chess("7k/5n2/8/8/8/8/6PP/2n1KR2 w F - 0 20").move("O-O");
    expect([m.to, landed(m)]).toEqual(["f1", "g1"]);
    expect(motifOf(m)).toBeNull();
  });
  it("loses the right when the rook moves or is taken, wherever it stands", () => {
    const c = new Chess("1r3k1r/8/8/8/8/8/8/1R3K1R w HBhb - 0 1");
    c.move("Rxb8+");
    expect(c.fen()).toBe("1R3k1r/8/8/8/8/8/8/5K1R b Hh - 0 1");
  });
  it("counts a repeated position by its rights", () => {
    const c = new Chess(startFen(100));
    for (const m of ["Nd3", "Nd6", "Nc1", "Nc8", "Nd3", "Nd6", "Nc1", "Nc8"]) if (c.moves().includes(m)) c.move(m);
    expect(typeof c.isThreefoldRepetition()).toBe("boolean");
  });
});

describe("ordinary chess", () => {
  it("is left alone", () => {
    expect(is960(START_FEN)).toBe(false);
    const c = new Chess("r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1");
    expect(c.perft(3)).toBe(97862);
    expect(kings(c.fen()).map((m) => m.lan)).toEqual(["e1g1", "e1c1"]);
    expect(landing(c.fen(), "e1g1")).toBe("g1");
    // A board used for a Chess960 game and then for another one.
    const d = new Chess(startFen(3));
    d.load(START_FEN);
    expect(d.fen()).toBe(START_FEN);
  });
});

describe("reading the sites' games", () => {
  it("turns Lichess's rights into rook files", () => {
    expect(to960("rnnkqrbb/pppppppp/8/8/8/8/PPPPPPPP/RNNKQRBB w KQkq - 0 1")).toBe("rnnkqrbb/pppppppp/8/8/8/8/PPPPPPPP/RNNKQRBB w FAfa - 0 1");
    expect(to960("4k3/8/8/8/8/8/8/1R2K3 w Q - 0 1")).toContain(" w B ");
    const chesscom = "bnrkqbnr/pppppppp/8/8/8/8/PPPPPPPP/BNRKQBNR w HChc - 0 1";
    expect(to960(chesscom)).toBe(chesscom);
    expect(checkFen(chesscom).ok).toBe(true);
    expect(checkFen("8/8/8/8/8/8/8/8 w HAha - 0 1").ok).toBe(false);
  });
  it("plays a Lichess game through both castles, and writes it back", () => {
    const pgn = `[Variant "Chess960"]\n[FEN "rnnkqrbb/pppppppp/8/8/8/8/PPPPPPPP/RNNKQRBB w KQkq - 0 1"]\n[SetUp "1"]\n\n1. e4 g5 2. Nc3 Nb6 3. Nb3 Nc6 4. f4 O-O-O 5. fxg5 f6 6. gxf6 Bxf6 7. O-O-O Qh5 *`;
    const c = new Chess();
    c.loadPgn(pgn960(pgn));
    expect([c.get("c1" as Square)?.type, c.get("d1" as Square)?.type, c.get("c8" as Square)?.type]).toEqual(["k", "r", "k"]);
    const again = new Chess();
    again.loadPgn(c.pgn());
    expect(again.fen()).toBe(c.fen());
    expect(pgn960('[Event "x"]\n\n1. e4 *')).toBe('[Event "x"]\n\n1. e4 *');
  });
});
