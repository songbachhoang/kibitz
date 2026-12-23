import { describe, expect, it } from "vitest";
import { CONCEPTS } from "./concepts";
import { ENDGAMES } from "./endgames";
import type { TurningPoint } from "./lesson";
import { beginnerPoints, CONCEPT_LEVEL, ENDGAME_LEVEL, forLevel, levelForRating, levelFromGames, sanWords, settleLevel, symbolWords, TRAP_LEVEL, type Level } from "./levels";
import { TRAPS } from "./traps";

describe("levels", () => {
  it("tags every concept, endgame and trap, and nothing else", () => {
    expect(Object.keys(CONCEPT_LEVEL).sort()).toEqual(CONCEPTS.map((c) => c.id).sort());
    expect(Object.keys(ENDGAME_LEVEL).sort()).toEqual(ENDGAMES.map((e) => e.id).sort());
    expect(Object.keys(TRAP_LEVEL).sort()).toEqual(TRAPS.map((t) => t.id).sort());
  });

  it("splits ratings per site", () => {
    expect(levelForRating("chesscom", 450)).toBe("beginner");
    expect(levelForRating("chesscom", 850)).toBe("improving");
    expect(levelForRating("chesscom", 1300)).toBe("club");
    expect(levelForRating("lichess", 1050)).toBe("beginner");
    expect(levelForRating("lichess", 1500)).toBe("improving");
    expect(levelForRating("lichess", 1900)).toBe("club");
  });

  it("reads the level from the median of recent rapid and blitz games on the site played most", () => {
    const g = (rating: number, i: number, extra: object = {}) => ({ source: "chesscom" as const, side: "w" as const, whiteElo: rating, timeClass: "rapid", endTime: i, ...extra });
    expect(levelFromGames([])).toBeUndefined();
    expect(levelFromGames([g(0, 1)])).toBeUndefined();
    // Too few rapid or blitz games: any rated game will do.
    expect(levelFromGames([g(500, 1), g(520, 2, { timeClass: "daily" })])).toEqual({ level: "beginner", site: "chesscom", rating: 510 });
    expect(levelFromGames([g(500, 1), g(520, 2), g(2000, 3, { timeClass: "bullet" }), g(540, 4)])).toEqual({ level: "beginner", site: "chesscom", rating: 520 });
    const black = { side: "b" as const, whiteElo: 3000 };
    expect(levelFromGames([g(0, 1, { ...black, blackElo: 1400 }), g(0, 2, { ...black, blackElo: 1450 }), g(0, 3, { ...black, blackElo: 1350 })])?.level).toBe("club");
    // Chess960 has a rating of its own.
    expect(levelFromGames([g(500, 1), g(2000, 2, { variant: "chess960" })])?.rating).toBe(500);
    // Only the last ten count.
    const old = Array.from({ length: 10 }, (_, i) => g(1500, i));
    const recent = Array.from({ length: 10 }, (_, i) => g(500, 100 + i));
    expect(levelFromGames([...old, ...recent])?.rating).toBe(500);
  });

  it("keeps the level you have until the rating is clearly past the cut", () => {
    const at = (rating: number) => ({ level: levelForRating("chesscom", rating), site: "chesscom" as const, rating });
    expect(settleLevel(undefined, at(610))).toBe("improving");
    expect(settleLevel("beginner", at(610))).toBe("beginner");
    expect(settleLevel("beginner", at(650))).toBe("improving");
    expect(settleLevel("improving", at(580))).toBe("improving");
    expect(settleLevel("improving", at(540))).toBe("beginner");
    expect(settleLevel("improving", at(1350))).toBe("club");
    expect(settleLevel("beginner", at(1500))).toBe("club");
  });

  it("orders items by level: yours, then harder, then easier", () => {
    const items = ["c1", "b1", "i1", "b2", "c2", "i2"];
    const lv = (s: string): Level => (s[0] === "b" ? "beginner" : s[0] === "i" ? "improving" : "club");
    expect(forLevel(items, lv, "beginner")).toEqual(["b1", "b2", "i1", "i2", "c1", "c2"]);
    expect(forLevel(items, lv, "improving")).toEqual(["i1", "i2", "c1", "c2", "b1", "b2"]);
    expect(forLevel(items, lv, "club")).toEqual(["c1", "c2", "i1", "i2", "b1", "b2"]);
  });

  it("puts moves and evaluations into words", () => {
    expect(sanWords("Nxe5")).toBe("knight takes on e5");
    expect(sanWords("e4")).toBe("pawn to e4");
    expect(sanWords("exd5")).toBe("pawn takes on d5");
    expect(sanWords("e8=Q+")).toBe("pawn to e8, becomes a queen, check");
    expect(sanWords("Qh7#")).toBe("queen to h7, checkmate");
    expect(sanWords("O-O")).toBe("castles kingside");
    expect(sanWords("O-O-O+")).toBe("castles queenside, check");
    expect(sanWords("Raxd1?")).toBe("rook takes on d1");
    expect(symbolWords("±", "w")).toBe("You're better");
    expect(symbolWords("±", "b")).toBe("You're worse");
    expect(symbolWords("=", "b")).toBe("About equal");
    expect(symbolWords("−+", "b")).toBe("You're winning");
  });

  it("keeps a beginner's lesson to the two biggest material swings", () => {
    const tp = (ply: number, cls: TurningPoint["cls"], theme: TurningPoint["theme"], winBefore: number, winAfter: number, kind: TurningPoint["kind"] = "mistake") =>
      ({ ply, cls, theme, winBefore, winAfter, kind }) as TurningPoint;
    const quiet = tp(10, "mistake", "pawns", 60, 40);
    const fork = tp(20, "mistake", "fork", 50, 20);
    const blunder = tp(30, "blunder", "activity", 40, 5);
    const pin = tp(40, "mistake", "pin", 30, 20);
    expect(beginnerPoints([quiet, fork, blunder, pin]).map((t) => t.ply)).toEqual([20, 30]);
    expect(beginnerPoints([quiet]).map((t) => t.ply)).toEqual([10]);
    const best = tp(5, "great", undefined, 50, 55, "highlight");
    expect(beginnerPoints([best])).toEqual([best]);
  });
});
