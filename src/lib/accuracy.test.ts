import { describe, expect, it } from "vitest";
import lichess from "./__fixtures__/lichess-accuracy.json";
import reviews from "./__fixtures__/reviews.json";
import { gameAccuracy, moveAccuracy, refreshAccuracy, refreshNotes } from "./analysis";
import type { PositionEval, Review, Side } from "./types";

const at = (e: number | string): PositionEval => ({ fen: "", pv: [], depth: 0, ...(typeof e === "string" ? { mate: Number(e.slice(1)) } : { cp: e }) });

/** Accuracy from the scores alone: a game's start, then the score after each move. */
function accuracy(scores: (number | string)[]) {
  const evals = scores.map(at);
  const moves = evals.slice(1).map((e, i) => {
    const color: Side = i % 2 ? "b" : "w";
    return { color, accuracy: moveAccuracy(evals[i], e, color) };
  });
  return gameAccuracy(moves, evals);
}

describe("accuracy", () => {
  it("is what Lichess gives for the same scores", () => {
    // Scores and accuracy of 15 analysed games, from Lichess's game export. It starts every game at +0.15.
    for (const g of lichess) expect(accuracy([15, ...g.evals]), `${g.evals.length} plies`).toEqual({ w: g.w, b: g.b });
  });

  it("one terrible move counts for more than an average would show", () => {
    const quiet = Array.from({ length: 40 }, () => 20);
    expect(accuracy(quiet)).toEqual({ w: 100, b: 100 });
    // White throws a level game away on move 20: a plain average of 20 moves would still say 96.
    const { w, b } = accuracy([...quiet.slice(0, 38), 20, -900, -900]);
    expect(w).toBeLessThan(70);
    expect(b).toBe(100);
  });

  it("a win that gets slower stays accurate", () => {
    expect(moveAccuracy(at("m3"), at(1200), "w")).toBe(100);
    expect(moveAccuracy(at("m-3"), at(-1200), "b")).toBe(100);
  });

  it("copes with games of no moves and one move", () => {
    expect(accuracy([15])).toEqual({ w: null, b: null });
    expect(accuracy([15, 20])).toEqual({ w: 100, b: null });
  });

  it("a review saved with the old accuracy gets the new one", () => {
    const { pgn, review } = (reviews as unknown as Record<string, { pgn: string; review: Review }>).club;
    const fresh = refreshAccuracy(review);
    expect(fresh.accuracy).toEqual({ w: 44, b: 51 }); // both sides blunder; the plain average said 87 and 89
    expect(fresh.moves.map((m) => m.explanation)).toEqual(review.moves.map((m) => m.explanation));
    expect(refreshAccuracy(fresh)).toBe(fresh);
    // The same as working every move out again.
    expect(refreshAccuracy(refreshNotes({ ...review, notes: 1 }, pgn)).moves.map((m) => m.accuracy)).toEqual(fresh.moves.map((m) => m.accuracy));
  });
});
