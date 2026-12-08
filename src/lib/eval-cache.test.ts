import { describe, expect, it } from "vitest";
import { reviewGame } from "./analysis";
import { evalKey, memoryEvalCache } from "./eval-cache";
import type { Engine, EngineResult } from "./uci";

// A stand-in engine: every position scores +0.20 with the first legal-looking move as best, and it
// counts how often it's asked. Enough to see whether a review reached the engine.
function fakeEngine() {
  const asked: { fen: string; depth: number }[] = [];
  const engine = {
    async analyse(fen: string, depth: number): Promise<EngineResult> {
      asked.push({ fen, depth });
      return { lines: [{ cp: 20, pv: ["e2e4"], depth }], best: "e2e4" };
    },
  } as unknown as Engine;
  return { engine, asked };
}

const PGN = `[White "A"] [Black "B"] [Result "1-0"]
1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3# 0-1`;

describe("evalKey", () => {
  it("ignores the move counters but keeps en passant", () => {
    const a = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1";
    expect(evalKey(a)).toBe(evalKey(a.replace("0 1", "4 12")));
    expect(evalKey(a)).not.toBe(evalKey(a.replace(" e3 ", " - ")));
  });
});

describe("memoryEvalCache", () => {
  const fen = "8/8/8/8/8/8/8/K6k w - - 0 1";
  it("serves an eval searched at least as deep, the shallowest first", () => {
    const c = memoryEvalCache();
    c.put({ fen, cp: 1, pv: [], depth: 14 });
    c.put({ fen, cp: 2, pv: [], depth: 18 });
    expect(c.get(fen, 10)?.cp).toBe(1);
    expect(c.get(fen, 14)?.cp).toBe(1);
    expect(c.get(fen, 16)?.cp).toBe(2);
    expect(c.get(fen, 20)).toBeUndefined();
  });
});

describe("reviewGame with a cache", () => {
  it("asks the engine nothing the second time, and gives the same review", async () => {
    const cache = memoryEvalCache();
    const first = fakeEngine();
    const a = await reviewGame(PGN, first.engine, 14, () => {}, { cache, recheckDepth: 18 });
    expect(first.asked.length).toBeGreaterThan(0);

    const second = fakeEngine();
    const b = await reviewGame(PGN, second.engine, 14, () => {}, { cache, recheckDepth: 18 });
    expect(second.asked).toEqual([]);
    expect(b.moves).toEqual(a.moves);
    expect(b.evals).toEqual(a.evals);
  });

  it("searches again when a deeper review is asked for", async () => {
    const cache = memoryEvalCache();
    await reviewGame(PGN, fakeEngine().engine, 12, () => {}, { cache });
    const deeper = fakeEngine();
    await reviewGame(PGN, deeper.engine, 14, () => {}, { cache });
    expect(deeper.asked.some((q) => q.depth === 14)).toBe(true);
  });
});
