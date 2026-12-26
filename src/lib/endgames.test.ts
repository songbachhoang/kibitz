import { describe, expect, it } from "vitest";
import { Chess, validateFen } from "chess.js";
import {
  afterReply,
  afterYourMove,
  CONFIRM_DEPTH,
  ENDGAME_GROUPS,
  ENDGAMES,
  endgameFor,
  forUser,
  formatScore,
  getEndgame,
  HOLD_MOVES,
  judge,
  keyFen,
  material,
  outlook,
  overOf,
  PLAY_DEPTH,
  userSide,
  WIN_CP,
  type Position,
} from "./endgames";
import type { EngineResult } from "./uci";

const eg = (id: string) => getEndgame(id)!;
const SQUARE = /^[a-h][1-8]$/;

describe("endgame positions", () => {
  it("has 25 endgames in every group, with unique ids", () => {
    expect(ENDGAMES).toHaveLength(25);
    expect(new Set(ENDGAMES.map((e) => e.id)).size).toBe(25);
    for (const g of ENDGAME_GROUPS) expect(ENDGAMES.some((e) => e.group === g), g).toBe(true);
  });

  it("every start and key position is legal, and the mistake is a legal first move", () => {
    for (const e of ENDGAMES) {
      for (const fen of [e.start, keyFen(e)]) {
        expect(validateFen(fen).ok, `${e.id}: ${fen}`).toBe(true);
        const c = new Chess(fen);
        expect(c.isGameOver(), e.id).toBe(false);
      }
      expect(e.key.squares.length, e.id).toBeGreaterThan(0);
      for (const s of e.key.squares) expect(s, e.id).toMatch(SQUARE);
      if (e.mistake) expect(() => new Chess(e.start).move({ from: e.mistake!.slice(0, 2), to: e.mistake!.slice(2, 4) }), e.id).not.toThrow();
      expect(e.goal === "win" ? !!e.win : !e.win, e.id).toBe(true);
    }
  });

  it("matches the material each endgame is about", () => {
    expect(material(eg("lucena").start)).toEqual({ w: "kpr", b: "kr" });
    expect(material(eg("wrong-bishop").start)).toEqual({ w: "bkp", b: "k" });
  });
});

describe("scores and outlook", () => {
  it("flips the engine's side-to-move score to your side", () => {
    expect(forUser({ cp: 300 }, "b", "w")).toEqual({ cp: -300, mate: undefined });
    expect(forUser({ mate: -3 }, "b", "w")).toEqual({ cp: undefined, mate: 3 });
    expect(forUser({ cp: 40 }, "w", "w")).toEqual({ cp: 40 });
  });

  it(`calls ±${WIN_CP} cp a win, anything between a draw`, () => {
    expect(outlook({ cp: WIN_CP })).toBe("winning");
    expect(outlook({ cp: WIN_CP - 1 })).toBe("drawn");
    expect(outlook({ cp: -WIN_CP })).toBe("losing");
    expect(outlook({ cp: 0 })).toBe("drawn");
    expect(outlook({ mate: 4 })).toBe("winning");
    expect(outlook({ mate: -1 })).toBe("losing");
  });

  it("formats scores from your side", () => {
    expect(formatScore({ cp: 437 })).toBe("+4.4");
    expect(formatScore({ cp: -21 })).toBe("−0.2");
    expect(formatScore({ cp: 0 })).toBe("0.0");
    expect(formatScore({ cp: 3 })).toBe("0.0");
    expect(formatScore({ cp: -4 })).toBe("0.0");
    expect(formatScore({ cp: -8760 })).toBe("<−20");
    expect(formatScore({ mate: 3 })).toBe("mate in 3");
    expect(formatScore({ mate: -2 })).toBe("mated in 2");
  });
});

describe("judging success and failure", () => {
  const pos = (over: Position["over"], mover: "w" | "b", extra: Partial<Position> = {}): Position => ({ fen: "8/8/8/8/8/8/8/K6k w - - 0 1", mover, over, userMoves: 3, ...extra });

  it("checkmate: success when you mate, failure when you're mated", () => {
    expect(judge(eg("queen-mate"), pos("checkmate", "w"))).toMatchObject({ state: "success", byEval: false });
    expect(judge(eg("philidor"), pos("checkmate", "w"))).toMatchObject({ state: "failed" });
    expect(judge(eg("philidor"), pos("checkmate", "b"))).toMatchObject({ state: "success" }); // you mate them
  });

  it("a draw by the rules ends a win as a failure and a defence as a success", () => {
    for (const over of ["stalemate", "repetition", "insufficient", "fifty-moves"] as const) {
      expect(judge(eg("queen-mate"), pos(over, "w")), over).toMatchObject({ state: "failed", byEval: false });
      expect(judge(eg("philidor"), pos(over, "w")), over).toMatchObject({ state: "success", byEval: false });
    }
  });

  it("without a score, only the rules count", () => {
    expect(judge(eg("lucena"), pos(null, "w"))).toEqual({ state: "playing" });
  });

  it("a win slips when the engine no longer sees one", () => {
    const e = eg("lucena");
    const p = pos(null, "w", { fen: e.start });
    expect(judge(e, p, { cp: 437 })).toEqual({ state: "playing" });
    expect(judge(e, p, { cp: 12 })).toMatchObject({ state: "failed", byEval: true });
    expect(judge(e, p, { mate: -5 })).toMatchObject({ state: "failed", byEval: true });
  });

  it("uses the endgame's own line where Stockfish scores a sure win low", () => {
    // 1.Bd3 here wins by the endgame tables, and Stockfish calls it +2.42.
    const won = pos(null, "w", { fen: "8/8/2k5/8/3B4/3B4/3K4/8 b - - 7 4" });
    expect(judge(eg("two-bishops"), won, { cp: 242 })).toEqual({ state: "playing" });
    expect(judge(eg("two-bishops"), won, { cp: 33 })).toMatchObject({ state: "failed" });
    expect(judge(eg("queen-mate"), won, { cp: 242 })).toMatchObject({ state: "failed" });
  });

  it("a queen ending counts once you queen, or their last pawn falls, and it's still won", () => {
    const e = eg("key-squares");
    const queened = { fen: "4Q3/8/8/8/2k5/8/8/4K3 b - - 0 9", promoted: true };
    expect(judge(e, pos(null, "w", queened), { mate: 9 })).toMatchObject({ state: "success", byEval: true });
    // Queened, but the queen falls next move: not a win.
    expect(judge(e, pos(null, "w", queened), { cp: 0 })).toMatchObject({ state: "failed" });
    // A queen up with their pawns still on the board, no promotion this move: keep playing.
    const qp = eg("queen-vs-pawn");
    expect(judge(qp, pos(null, "w", { fen: qp.start }), { cp: 900 })).toEqual({ state: "playing" });
    expect(judge(qp, pos(null, "w", { fen: "8/8/8/8/8/2K5/8/3k2Q1 b - - 0 20" }), { mate: 6 })).toMatchObject({ state: "success" });
  });

  it("promotion doesn't end a mating lesson", () => {
    const e = eg("queen-mate");
    expect(judge(e, pos(null, "w", { fen: "4Q3/8/8/8/2k5/8/8/4K3 b - - 0 9", promoted: true }), { mate: 5 })).toEqual({ state: "playing" });
  });

  it("a defence fails when the engine sees a win for the other side, and holds after enough moves", () => {
    const e = eg("philidor");
    const p = (n: number) => pos(null, "b", { fen: e.start, userMoves: n });
    expect(judge(e, p(2), { cp: -WIN_CP })).toMatchObject({ state: "failed", byEval: true });
    expect(judge(e, p(HOLD_MOVES - 1), { cp: -20 })).toEqual({ state: "playing" });
    expect(judge(e, p(HOLD_MOVES), { cp: -20 })).toMatchObject({ state: "success", byEval: true });
  });

  it("a defence holds at once when no pawns are left and it's a draw", () => {
    const e = eg("philidor");
    expect(judge(e, pos(null, "b", { fen: "4k3/8/8/5K2/8/8/7R/r7 w - - 0 5" }), { cp: 0 })).toMatchObject({ state: "success" });
  });

  it("gets overOf from the game history", () => {
    const c = new Chess("8/8/8/4k3/8/8/8/R3K3 w - - 0 1");
    expect(overOf(c)).toBeNull();
    for (const m of ["Ra2", "Kd5", "Ra1", "Ke5", "Ra2", "Kd5", "Ra1", "Ke5"]) c.move(m);
    expect(overOf(c)).toBe("repetition");
    expect(overOf(new Chess("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1"))).toBe("stalemate");
    expect(overOf(new Chess("7k/6Q1/6K1/8/8/8/8/8 b - - 0 1"))).toBe("checkmate");
  });
});

describe("playing it out", () => {
  // A fake engine: a score per depth, from the side to move.
  const engine = (byDepth: Record<number, number>, best = "e8d8") => ({
    calls: [] as number[],
    async analyse(_fen: string, depth: number): Promise<EngineResult> {
      this.calls.push(depth);
      return { lines: [{ cp: byDepth[depth], depth, pv: [best] }], best };
    },
  });

  it("confirms a failure at the deeper search before it stands", async () => {
    const e = eg("opposition");
    const c = new Chess(e.start);
    c.move("Ke6");
    // Shallow search says draw (from Black, to move: 0), the deeper one says White wins.
    const flaky = engine({ [PLAY_DEPTH]: 0, [CONFIRM_DEPTH]: -600 });
    const t = await afterYourMove(e, c, flaky, { promoted: false, userMoves: 1 });
    expect(flaky.calls).toEqual([PLAY_DEPTH, CONFIRM_DEPTH]);
    expect(t.verdict).toEqual({ state: "playing" });
    expect(t.reply).toBe("e8d8");
    expect(t.score).toEqual({ cp: 600, mate: undefined });

    const c2 = new Chess(e.start);
    c2.move("e6");
    const sure = engine({ [PLAY_DEPTH]: 0, [CONFIRM_DEPTH]: 0 });
    const t2 = await afterYourMove(e, c2, sure, { promoted: false, userMoves: 1 });
    expect(t2.verdict).toMatchObject({ state: "failed" });
    expect(t2.reply).toBeUndefined();
  });

  it("doesn't ask the engine when the rules already decide", async () => {
    const e = eg("queen-mate");
    const c = new Chess("7k/8/6K1/8/8/8/8/5Q2 w - - 0 1");
    c.move("Qf8#");
    const none = engine({});
    const t = await afterYourMove(e, c, none, { promoted: false, userMoves: 5 });
    expect(t.verdict).toMatchObject({ state: "success", reason: "Checkmate." });
    expect(none.calls).toEqual([]);
  });

  it("judges the engine's reply by the rules", () => {
    const e = eg("queen-vs-rook-pawn");
    const c = new Chess("8/8/8/6K1/8/8/p1Q5/k7 w - - 0 1");
    c.move("Kf4"); // the engine's quiet move leaves Black, in the corner, stalemated
    expect(afterReply(e, c, 4)).toMatchObject({ state: "success" });
  });
});

describe("from a lesson to the endgame school", () => {
  it("links exact endgames, from either side", () => {
    expect(endgameFor("8/8/8/4k3/8/8/8/3QK3 w - - 0 60", "w")?.id).toBe("queen-mate");
    expect(endgameFor("8/8/8/4k3/8/8/8/3QK3 b - - 0 60", "b")).toBeUndefined(); // nothing to learn as the lone king
    expect(endgameFor("8/8/4k3/8/8/2K5/4P3/8 w - - 0 50", "w")?.id).toBe("key-squares");
    expect(endgameFor("8/8/4k3/8/8/2K5/4P3/8 b - - 0 50", "b")?.id).toBe("king-pawn-draw");
    expect(endgameFor("8/8/4k3/1K6/P7/8/8/8 b - - 0 50", "b")?.id).toBe("rook-pawn");
    expect(endgameFor("1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 50", "w")?.id).toBe("lucena");
    expect(endgameFor("4k3/7R/8/4PK2/8/8/8/r7 b - - 0 50", "b")?.id).toBe("philidor");
    expect(endgameFor("8/1r4k1/1P6/8/8/3K4/8/7R w - - 0 50", "w")?.id).toBe("rook-behind");
    expect(endgameFor("8/4k3/8/5K1P/8/3B4/8/8 b - - 0 50", "b")?.id).toBe("wrong-bishop");
    expect(endgameFor("8/8/8/8/8/8/3pk3/K5Q1 w - - 0 50", "w")?.id).toBe("queen-vs-pawn");
    expect(endgameFor("8/6Q1/8/6K1/8/8/pk6/8 b - - 0 50", "b")?.id).toBe("queen-vs-rook-pawn");
    expect(endgameFor("8/8/6p1/3k3p/P7/3K2PP/8/8 w - - 0 50", "b")?.id).toBe("outside-passer");
    expect(endgameFor("8/8/8/4k3/8/8/8/RR4K1 w - - 0 60", "w")?.id).toBe("two-rooks");
    expect(endgameFor("8/8/8/4k3/8/8/8/2B1KB2 w - - 0 60", "w")?.id).toBe("two-bishops");
    expect(endgameFor("8/8/2K5/4p3/4P3/6k1/8/8 b - - 0 50", "b")?.id).toBe("trebuchet");
    expect(endgameFor("R7/6k1/P7/8/8/5K2/8/r7 b - - 0 50", "b")?.id).toBe("vancura");
    // White's rook beside its pawn instead of stuck in front: the general rule, not Vancura.
    expect(endgameFor("8/6k1/PR6/8/8/5K2/8/r7 b - - 0 50", "b")?.id).toBe("rook-behind");
    // Vancura turned round: Black attacks with the h-pawn, White defends.
    expect(endgameFor("7R/8/2k5/8/8/7p/1K6/7r w - - 0 50", "w")?.id).toBe("vancura");
    expect(endgameFor("8/8/8/5K2/8/1Q6/2p5/1k6 b - - 0 50", "b")?.id).toBe("queen-vs-bishop-pawn");
    expect(endgameFor("8/4k3/6b1/3PP3/3K4/2B5/8/8 b - - 0 50", "b")?.id).toBe("opposite-bishops");
  });

  it("leaves positions that don't clearly fit unlinked", () => {
    // The right bishop for the h-pawn wins: not the wrong-bishop lesson.
    expect(endgameFor("8/4k3/8/5K1P/8/4B3/8/8 b - - 0 50", "b")).toBeUndefined();
    // Queen against a bishop pawn, from the queen's side: whether it wins depends on the king.
    expect(endgameFor("8/8/8/8/8/8/2pk4/K5Q1 w - - 0 50", "w")).toBeUndefined();
    // Two bishops on the same colour can't mate; bishops on the same colour are another story.
    expect(endgameFor("8/8/8/4k3/8/8/8/2B1K1B1 w - - 0 60", "w")).toBeUndefined();
    expect(endgameFor("8/4k3/5b2/3PP3/3K4/2B5/8/8 b - - 0 50", "b")).toBeUndefined();
    // One pawn each on the same file, but not blocked yet.
    expect(endgameFor("8/8/2K1p3/8/4P3/6k1/8/8 w - - 0 50", "w")).toBeUndefined();
    // Rook ending with two passed pawns, a busy middlegame, a symmetrical pawn ending.
    expect(endgameFor("8/1r4k1/1P6/8/6p1/3K4/8/7R w - - 0 50", "w")).toBeUndefined();
    expect(endgameFor("r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3", "w")).toBeUndefined();
    expect(endgameFor("8/5ppp/4k3/8/8/4K3/5PPP/8 w - - 0 40", "w")).toBeUndefined();
  });

  it("only links back to endgames that exist, for the side to move", () => {
    for (const e of ENDGAMES) {
      const found = endgameFor(e.start, userSide(e));
      if (found) expect(getEndgame(found.id)).toBeDefined();
    }
  });
});
