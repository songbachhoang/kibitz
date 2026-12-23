import { Chess } from "chess.js";
import { describe, expect, it, test } from "vitest";
import { branchLine, FIRST_OPENINGS, firstMoves, gameLine, learnLine, lessonKey, lessonSteps, nextOpening, openingCounts, replyShares, yourOpening, type PlayedGame } from "./opening-lesson";
import { getOpeningLesson, LESSONS } from "./opening-lessons";
import verified from "./opening-lessons/verified.json";
import { getOpening, OPENINGS } from "./opening-plans";
import { positionKey } from "./position-key.mjs";

const checked = verified as Record<string, { key: string; depth: number }>;

test("every opening in the library has a lesson", () => {
  expect(LESSONS.map((l) => l.id)).toEqual(OPENINGS.map((o) => o.id));
  for (const id of FIRST_OPENINGS) expect(getOpeningLesson(id)).toBeDefined();
});

describe.each(LESSONS.map((l) => [l.id, l] as const))("the %s lesson", (id, l) => {
  const opening = getOpening(id)!;

  it("builds the opening and ends on your move", () => {
    const line = learnLine(l);
    expect(line.map((m) => m.san).join(" ").startsWith(opening.moves)).toBe(true);
    expect(line.at(-1)!.color).toBe(l.side);
    expect(line.every((m) => m.note)).toBe(true);
  });

  it("has a legal line for each reply, each ending on your move", () => {
    expect(new Set(l.branches.map((b) => b.id)).size).toBe(l.branches.length);
    for (const b of l.branches) {
      const line = branchLine(l, b);
      expect(line[0].ply).toBe(l.learn.length);
      expect(line[0].color).not.toBe(l.side);
      expect(line.at(-1)!.color).toBe(l.side);
      for (const m of line.filter((m) => m.mistake)) expect(m.color).not.toBe(l.side);
    }
  });

  it("has a famous game that reaches the opening, with a move to find", () => {
    const line = gameLine(l.game);
    const target = new Chess();
    opening.moves.split(" ").forEach((m) => target.move(m));
    expect(line.some((m) => positionKey(m.after) === positionKey(target.fen()))).toBe(true);
    expect(line[l.game.ask.ply - 1].note).toBeTruthy();
    for (const ply of Object.keys(l.game.notes)) expect(line[Number(ply) - 1]).toBeDefined();
    if (new Chess(line.at(-1)!.after).isCheckmate()) expect(l.game.result).toBe(line.at(-1)!.color === "w" ? "1-0" : "0-1");
    expect(new Set(l.game.sources.map((s) => new URL(s).host)).size).toBe(2);
  });

  it("was checked by the engine as it stands (npm run lessons)", () => {
    expect(checked[id], `${id} is missing from verified.json`).toBeDefined();
    expect(checked[id].key).toBe(lessonKey(l));
    expect(checked[id].depth).toBeGreaterThanOrEqual(18);
  });
});

const italian = getOpeningLesson("italian")!;

test("steps: build, one per reply, then the game", () => {
  const steps = lessonSteps(italian, "Italian Game");
  expect(steps.map((s) => s.key)).toEqual(["build", "branch:two-knights", "branch:giuoco", "branch:fried-liver", "game"]);
  expect(steps[1].title).toBe("3…Nf6: The Two Knights");
  expect(steps.at(-1)!.detail).toBe("Anderssen–Dufresne, Berlin 1852");
});

test("reply shares come from the opening book, and never add up past 100", () => {
  const s = replyShares(italian)!;
  expect(s.Nf6).toBeGreaterThan(s.Bc5);
  for (const l of LESSONS) {
    const shares = replyShares(l);
    if (shares) expect(Object.values(shares).reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(103); // rounding
  }
});

const game = (id: string, moves: string, more: Partial<PlayedGame> = {}): PlayedGame => ({ id, side: "w", outcome: "win", endTime: Number(id), pgn: `[Event "Live Chess"]\n[White "A"]\n\n${moves}`, ...more });

test("reads a game's first moves without playing them", () => {
  expect(firstMoves('[Event "x"]\n[Site "https://x/a1"]\n\n1. e4 {[%clk 0:09:58]} 1... e5 {good (e4)} 2. Nf3 $1 (2. f4 exf4) 2... Nc6 3. Bc4 Bc5 4. O-O! Nf6?! 1-0', 7)).toEqual(["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "O-O"]);
  expect(firstMoves('[SetUp "1"]\n[FEN "8/8/8/8/8/8/8/K1k5 w - - 0 1"]\n\n1. Ka2', 5)).toBeNull();
});

test("your games: by reply, with the score and where you left the line", () => {
  const y = yourOpening(italian, [
    game("1", "1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Nc3 Bc5"),
    game("2", "1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Nc3 Nxe4", { outcome: "loss" }),
    game("3", "1. e4 e5 2. Bc4 Nc6 3. Nf3 Bc5 4. c3 d6 5. d4", { outcome: "draw" }), // another move order; Black left first
    game("4", "1. e4 e5 2. Nf3 Nc6 3. Bc4 h6 4. d4"),
    game("5", "1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Na5"),
    game("6", "1. e4 e5 2. Nf3 Nc6 3. Bb5 a6"), // the Ruy Lopez
    game("7", "1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5", { side: "b" }), // you were Black
  ]);
  expect(y.games).toEqual(["5", "4", "3", "2", "1"]);
  expect([y.win, y.draw, y.loss]).toEqual([3, 1, 1]);
  expect(y.branches.map((b) => [b.branch?.id, b.games.length])).toEqual([
    ["two-knights", 2],
    ["fried-liver", 1],
    ["giuoco", 1],
    [undefined, 1],
  ]);
  expect(y.branches[0].left).toEqual({ label: "4.Nc3", ply: 6, games: 2 });
  expect(y.branches[1].left).toBeUndefined();
  expect(y.branches[2].left).toBeUndefined();
});

test("counts your games per lesson, from its side", () => {
  const games = [game("11", "1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6"), game("12", "1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6", { side: "b" })];
  expect(openingCounts([italian], games)).toEqual({ italian: 1 });
});

test("the next lesson: the one under way, then the one you play, then a good first one", () => {
  const ids = ["italian", "london", "french"];
  const none = () => false;
  expect(nextOpening(ids, {}, none, {})).toEqual({ id: "italian", started: false });
  expect(nextOpening(ids, {}, none, { french: 5, italian: 1 })).toEqual({ id: "french", started: false });
  expect(nextOpening(ids, { london: { build: 10 }, italian: { build: 5 } }, none, { french: 5 })).toEqual({ id: "london", started: true });
  expect(nextOpening(ids, { london: { build: 10 } }, (id) => id === "london", {})).toEqual({ id: "italian", started: false });
  expect(nextOpening(ids, {}, () => true, {})).toBeUndefined();
});
