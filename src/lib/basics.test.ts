import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";
import { collectMoves, goalMove, getLesson, judgeGoal, lessonBest, LESSONS, lessonStars, nextLesson, shortestCollect, UNITS, whiteAgain } from "./basics";
import { CONCEPTS } from "./concepts";
import { EASY_SETS } from "./easy-sets";
import { ENDGAMES } from "./endgames";
import { TRAPS } from "./traps";

const tasks = LESSONS.flatMap((l) => l.tasks.map((t) => ({ lesson: l.id, ...t })));

describe("Start here lessons", () => {
  it("every position loads and has White to move in collect and move tasks", () => {
    for (const t of tasks) {
      const c = new Chess(t.fen);
      if (t.kind !== "quiz") expect(c.turn(), t.lesson).toBe("w");
    }
  });

  it("every collect task can be finished, and quickly", () => {
    for (const t of tasks.filter((t) => t.kind === "collect")) {
      const best = shortestCollect(t.fen);
      expect(best, `${t.lesson}: ${t.fen}`).toBeDefined();
      expect(t.best, `${t.lesson}: ${t.fen}`).toBe(best!.moves);
      expect(best!.moves, t.lesson).toBeGreaterThan(0);
      expect(best!.moves, t.lesson).toBeLessThanOrEqual(6);
      // The white king is never in check at the start, so every piece can move.
      expect(new Chess(t.fen).isCheck(), t.lesson).toBe(false);
    }
  });

  it("stars count a lesson's moves against the shortest way", () => {
    const rook = getLesson("rook")!;
    expect(lessonBest(rook)).toBe(4);
    expect([4, 5, 6, 7, 30].map((n) => lessonStars(rook, n))).toEqual([3, 2, 2, 1, 1]);
    // Finished before stars existed: nothing counted yet, so there are three to win.
    expect(lessonStars(rook)).toBe(0);
    // Nothing to count in a lesson of single moves and questions.
    expect(lessonStars(getLesson("checkmate")!, 3)).toBeUndefined();
    expect(LESSONS.filter((l) => lessonBest(l)).map((l) => l.id)).toEqual(["rook", "bishop", "queen", "king", "knight", "pawn"]);
  });

  it("a collect task never lets you take the king", () => {
    // Rook on the same file as the black king: chess.js would list Rxh8.
    const fen = "7k/8/8/8/8/8/8/7R w - - 0 1".replace("7R", "K6R");
    expect(new Chess(fen).moves().some((m) => m.includes("h8"))).toBe(true);
    expect(collectMoves(fen).some((m) => m.to === "h8")).toBe(false);
  });

  it("whiteAgain hands the move back to White", () => {
    expect(whiteAgain("7k/8/8/8/8/8/8/R6K b - e3 0 1")).toBe("7k/8/8/8/8/8/8/R6K w - - 0 1");
  });

  it("every move task has an answer, and the moves that don't fit are explained", () => {
    for (const t of tasks) {
      if (t.kind !== "move") continue;
      const answer = goalMove(t.fen, t.goal);
      expect(answer, `${t.lesson}: ${t.prompt}`).toBeDefined();
      expect(judgeGoal(t.fen, answer!, t.goal).ok).toBe(true);
    }
  });

  it("judges the three ways out of check apart", () => {
    const block = "r6k/8/8/8/8/8/1P6/KB6 w - - 0 1";
    expect(judgeGoal(block, "b1a2", "escape-block").ok).toBe(true);
    const capture = "7k/8/8/8/4B3/8/PP6/K6r w - - 0 1";
    expect(judgeGoal(capture, "e4h1", "escape-capture").ok).toBe(true);
    expect(judgeGoal(capture, "e4b1", "escape-capture").ok).toBe(false);
    expect(judgeGoal(capture, "e4b1", "escape-block").ok).toBe(true);
    expect(judgeGoal("r6k/8/8/8/8/8/8/K7 w - - 0 1", "a1b1", "escape-king").ok).toBe(true);
  });

  it("calls a stalemating queen move stalemate", () => {
    const fen = "7k/8/6K1/8/8/8/5Q2/8 w - - 0 1";
    const r = judgeGoal(fen, "f2f7", "mate");
    expect(r.ok).toBe(false);
    expect(!r.ok && r.message).toMatch(/Stalemate/);
    expect(judgeGoal(fen, "f2f8", "mate").ok).toBe(true);
  });

  it("quiz answers match the rules", () => {
    const quiz = tasks.filter((t) => t.kind === "quiz");
    const truth = (fen: string) => {
      const c = new Chess(fen);
      return c.isCheckmate() ? "Checkmate" : c.isStalemate() ? "Stalemate" : "Neither";
    };
    for (const q of quiz) {
      const said = q.options[q.answer];
      if (q.prompt.includes("castle")) {
        const kingside = new Chess(q.fen).moves({ verbose: true }).some((m) => m.isKingsideCastle());
        expect(said, q.prompt).toBe(kingside ? "Yes" : "No");
      } else if (said.startsWith("Yes") || said.startsWith("No")) {
        expect(said.startsWith("Yes"), q.prompt).toBe(truth(q.fen) === "Checkmate");
      } else {
        expect(said, q.fen).toBe(truth(q.fen));
      }
    }
  });

  it("units link only to things that exist", () => {
    for (const u of UNITS)
      for (const i of u.items) {
        if (i.kind === "concept") expect(CONCEPTS.some((c) => c.id === i.id), i.id).toBe(true);
        if (i.kind === "endgame") expect(ENDGAMES.some((e) => e.id === i.id), i.id).toBe(true);
        if (i.kind === "trap") expect(TRAPS.some((t) => t.id === i.id), i.id).toBe(true);
        if (i.kind === "easy") expect(Object.hasOwn(EASY_SETS, i.set)).toBe(true);
      }
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length);
    expect(nextLesson("rook")?.id).toBe("bishop");
    expect(nextLesson("en-passant")).toBeUndefined();
  });
});
