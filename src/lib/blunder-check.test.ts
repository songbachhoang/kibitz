import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";
import { buildMoves, playLine } from "./analysis";
import { CHECK_ROUND, checkDue, checkRound, checksFrom, safeFirst, STARTER, type Check } from "./blunder-check";
import type { PositionEval } from "./types";

const DAY = 86_400_000;
const at = (fen: string, cp: number, pv: string[]): PositionEval => ({ fen, cp, pv, best: pv[0], depth: 14 });

// White's queen can go to d5, where the c6 pawn takes it, or step to d2.
const FEN = "4k3/pp3ppp/2p5/8/8/8/PPP2PPP/3QK3 w - - 0 20";
function review(before: Partial<PositionEval> = {}, after: Partial<PositionEval> = {}) {
  const [move] = playLine(FEN, ["d1d5"], 1);
  const evals = [{ ...at(FEN, 900, ["d1d2", "a7a6"]), ...before }, { ...at(move.after, -300, ["c6d5", "e1d2"]), ...after }];
  return { moves: buildMoves([move], evals), evals };
}

describe("checksFrom", () => {
  it("keeps a blunder with the move that was safe and what it runs into", () => {
    const [c, ...more] = checksFrom(review(), "g1");
    expect(more).toEqual([]);
    expect(c).toMatchObject({ id: "g1:1", fen: FEN, safe: "d1d2", bad: "d1d5", line: ["c6d5"], now: true });
    expect(c.why).toMatch(/queen/);
    expect(c.plain).toMatch(/queen/);
  });
  it("only takes the side asked for", () => {
    expect(checksFrom(review(), "g1", "w")).toHaveLength(1);
    expect(checksFrom(review(), "g1", "b")).toEqual([]);
  });
  it("leaves out a position that was lost anyway", () => {
    expect(checksFrom(review({ cp: -900 }, { cp: -2000 }), "g1")).toEqual([]);
  });
  it("leaves out a position where the better move loses something too", () => {
    expect(checksFrom(review({ pv: ["d1d6", "a7a6", "d6d5", "c6d5", "e1d2"], best: "d1d6" }), "g1")).toEqual([]);
  });
  it("leaves out a position where the better move just wins a piece", () => {
    const fen = "4k3/pp1r1ppp/2p5/8/8/8/PPP2PPP/3QK3 w - - 0 20";
    const [move] = playLine(fen, ["d1d5"], 1);
    const evals = [at(fen, 1200, ["d1d7", "e8f8", "d7d8"]), at(move.after, -300, ["c6d5", "e1e2"])];
    expect(checksFrom({ moves: buildMoves([move], evals), evals }, "g1")).toEqual([]);
  });
  it("leaves out a position where the better move mates", () => {
    expect(checksFrom(review({ cp: undefined, mate: 2 }), "g1")).toEqual([]);
  });
  it("counts taking a protected piece as lost at once, though the trade takes three moves", () => {
    const fen = "3rk3/3p1ppp/2p5/3n4/8/8/PPP2PPP/3RK1N1 w - - 0 20";
    const [move] = playLine(fen, ["d1d5"], 1);
    const evals = [at(fen, 0, ["g1f3", "e8e7"]), at(move.after, -400, ["c6d5", "g1f3"])];
    expect(checksFrom({ moves: buildMoves([move], evals), evals }, "g1")).toMatchObject([{ bad: "d1d5", now: true }]);
  });
  it("leaves out a mistake whose cost the line doesn't show", () => {
    expect(checksFrom(review({}, { pv: ["a7a6"] }), "g1")).toEqual([]);
  });
});

describe("the starter set", () => {
  it("has enough for weeks, with plenty for players just starting", () => {
    expect(STARTER.length).toBeGreaterThanOrEqual(150);
    expect(STARTER.filter((c) => c.now).length).toBeGreaterThanOrEqual(50);
    expect(new Set(STARTER.map((c) => c.id)).size).toBe(STARTER.length);
  });
  it("can be played: two different moves, and the line after the bad one", () => {
    for (const c of STARTER) {
      expect(c.safe, c.id).not.toBe(c.bad);
      expect(playLine(c.fen, [c.safe], 1), c.id).toHaveLength(1);
      expect(playLine(c.fen, [c.bad, ...c.line], 20), c.id).toHaveLength(1 + c.line.length);
      expect(c.why.length, c.id).toBeGreaterThan(10);
      expect(c.plain.length, c.id).toBeGreaterThan(10);
    }
  });
  it("mixes mates and lost pieces, also for players just starting", () => {
    const first = checkRound([], {}, "beginner", 0).map((c) => /mate/.test(c.why));
    expect(first.filter(Boolean).length).toBeGreaterThanOrEqual(3);
    expect(first.filter((m) => !m).length).toBeGreaterThanOrEqual(3);
  });
  it("never calls a move safe that gets mated at once", () => {
    for (const c of STARTER) {
      const after = new Chess(playLine(c.fen, [c.safe], 1)[0].after);
      expect(after.moves().some((m) => m.endsWith("#")), c.id).toBe(false);
    }
  });
});

describe("checkRound", () => {
  const mine: Check[] = [1, 2, 3].map((n) => ({ ...STARTER[0], id: `mine:${n}`, now: n !== 2 }));
  it("starts with your own games", () => {
    const r = checkRound(mine, {}, "improving", 0);
    expect(r).toHaveLength(CHECK_ROUND);
    expect(r.slice(0, 3).map((c) => c.id)).toEqual(["mine:1", "mine:2", "mine:3"]);
  });
  it("gives players just starting what's lost on the next move", () => {
    const r = checkRound(mine, {}, "beginner", 0);
    expect(r.every((c) => c.now)).toBe(true);
    expect(r.map((c) => c.id)).not.toContain("mine:2");
  });
  it("brings a missed one back the next day, not the same day", () => {
    const log = { "mine:1": { right: false, at: 0 }, "mine:3": { right: true, at: 0 } };
    expect(checkRound(mine, log, "improving", DAY / 2)[0].id).toBe("mine:2");
    expect(checkRound(mine, log, "improving", DAY)[0].id).toBe("mine:1");
    expect(checkRound(mine, log, "improving", DAY).map((c) => c.id)).not.toContain("mine:3");
  });
  it("is full even when everything was missed today", () => {
    const log = Object.fromEntries(STARTER.map((c) => [c.id, { right: false, at: 0 }]));
    expect(checkRound([], log, "beginner", 1000)).toHaveLength(CHECK_ROUND);
  });
  it("repeats the oldest once everything is done", () => {
    const log = Object.fromEntries([...mine, ...STARTER].map((c, i) => [c.id, { right: true, at: 1000 - i }]));
    expect(checkRound(mine, log, "improving", DAY)[0].id).toBe(STARTER.at(-1)!.id);
  });
});

it("is offered again after three days, and stays offered while you're at it", () => {
  const now = 10 * DAY;
  const today = (at: number) => at >= now - DAY / 2;
  expect(checkDue({}, now, today)).toBe(true);
  expect(checkDue({ a: { right: true, at: now - 2 * DAY } }, now, today)).toBe(false);
  expect(checkDue({ a: { right: true, at: now - 3 * DAY }, b: { right: true, at: now - 5 } }, now, today)).toBe(true);
});

it("doesn't give the safe move away by its place", () => {
  const first = STARTER.filter(safeFirst).length / STARTER.length;
  expect(first).toBeGreaterThan(0.4);
  expect(first).toBeLessThan(0.6);
  expect(safeFirst(STARTER[0])).toBe(safeFirst(STARTER[0]));
});
