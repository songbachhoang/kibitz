import { describe, expect, it } from "vitest";
import type { PracticeItem } from "./lines";
import type { Puzzle } from "./practice";
import { newCard } from "./srs";
import { buildWorkout, onceMore, type PuzzlePool } from "./workout";

const FEN = "4k3/8/8/8/8/8/8/3QK3 w - - 0 1";
const puzzle = (id: string): Puzzle => ({ id, fen: FEN, line: ["d1d7"] });
const card = (id: string) => newCard({ id, puzzle: puzzle(id), label: "1.Qd2?", game: "A vs B" }, "solved", 0);
const pool = (key: string, n: number, kind: PuzzlePool["kind"] = "theme"): PuzzlePool => ({ kind, key, puzzles: Array.from({ length: n }, (_, i) => puzzle(`${key}${i}`)) });
const line = (key: string): PracticeItem => ({ key, path: ["e4", "e5", "Nf3"], answer: "Nc6", also: [], fresh: false });
const kinds = (steps: { from: { kind: string } }[]) => steps.map((s) => s.from.kind);

describe("buildWorkout", () => {
  it("mixes ten positions, your own spread between the puzzles", () => {
    const w = buildWorkout({ cards: Array.from({ length: 9 }, (_, i) => card(`c${i}`)), lines: [line("a"), line("b"), line("c")], pools: [pool("fork", 40), pool("pin", 40)] });
    expect(w).toHaveLength(10);
    const k = kinds(w);
    expect([k.filter((x) => x === "card").length, k.filter((x) => x === "line").length, k.filter((x) => x === "theme").length]).toEqual([4, 2, 4]);
    expect(new Set(w.map((s) => s.id)).size).toBe(10);
  });
  it("puts a puzzle first, and yours between them, when there are fewer of yours", () => {
    const w = buildWorkout({ cards: [card("c0"), card("c1")], lines: [], pools: [pool("fork", 40), pool("pin", 40)] });
    expect(w).toHaveLength(10);
    expect(w[0].from.kind).toBe("theme");
    expect(kinds(w).join(" ")).not.toContain("card card");
  });
  it("gives the theme you need most every other puzzle", () => {
    const w = buildWorkout({ cards: [], lines: [], pools: [pool("fork", 40), pool("pin", 40), pool("skewer", 40)] });
    expect(w.map((s) => s.from.kind === "theme" && s.from.key)).toEqual(["fork", "pin", "fork", "skewer", "fork", "pin", "fork", "skewer", "fork", "pin"]);
  });
  it("fills up with your own positions when the puzzles run out", () => {
    const w = buildWorkout({ cards: Array.from({ length: 12 }, (_, i) => card(`c${i}`)), lines: [], pools: [pool("fork", 1)] });
    expect(w).toHaveLength(10);
    expect(kinds(w).filter((x) => x === "card")).toHaveLength(9);
    expect(buildWorkout({ cards: [], lines: [], pools: [] })).toEqual([]);
  });
  it("doesn't give one position twice", () => {
    const w = buildWorkout({ cards: [card("line:a:b8c6"), card("x")], lines: [line("a")], pools: [pool("fork", 3), pool("fork", 3)] });
    expect(w.map((s) => s.id).sort()).toEqual(["card:x", "line:a", "theme:fork:fork0", "theme:fork:fork1", "theme:fork:fork2"]);
  });
  it("brings a miss back once", () => {
    const [s] = buildWorkout({ cards: [card("x")], lines: [], pools: [] });
    const again = onceMore(s)!;
    expect(again.again).toBe(true);
    expect(onceMore(again)).toBeUndefined();
  });
});
