import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";
import { EASY_SETS, easyPuzzles, type EasySet } from "./easy-sets";
import { solution } from "./practice";

describe("beginners' puzzle sets", () => {
  it("has 40 puzzles per set, easiest first, all under 900", () => {
    for (const set of Object.keys(EASY_SETS) as EasySet[]) {
      const ps = easyPuzzles(set);
      expect(ps.length, set).toBe(40);
      expect(ps.every((p) => p.rating! <= 900)).toBe(true);
      expect(ps.map((p) => p.rating)).toEqual([...ps.map((p) => p.rating)].sort((a, b) => a! - b!));
    }
  });

  it("each line does what its set says", () => {
    for (const p of easyPuzzles("mate-in-1")) {
      expect(p.line.length).toBe(1);
      expect(new Chess(solution(p).at(-1)!.after).isCheckmate(), p.id).toBe(true);
    }
    for (const p of easyPuzzles("mate-in-2")) {
      expect(p.line.length).toBe(3);
      expect(new Chess(solution(p).at(-1)!.after).isCheckmate(), p.id).toBe(true);
    }
    for (const p of easyPuzzles("free-piece")) {
      expect(p.line.length).toBe(1);
      const c = new Chess(p.fen);
      const m = c.move({ from: p.line[0].slice(0, 2), to: p.line[0].slice(2, 4), promotion: p.line[0][4] });
      expect(m.captured, p.id).toBeDefined();
    }
  });
});
