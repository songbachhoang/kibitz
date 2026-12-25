import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildLesson } from "./lesson";
import { namesAnswer, reviewMoments } from "./moments";
import { metaFromPgn } from "./pgn";
import { findCard, findPuzzle, forSharing, gameCard, goodMoves, sharedPgn, whoWon } from "./share";
import { packGame, unpackGame } from "./share-link";
import type { GameMeta, Review, Side } from "./types";

const fixtures = JSON.parse(readFileSync(new URL("./__fixtures__/reviews.json", import.meta.url), "utf8")) as Record<string, { pgn: string; review: Review }>;
const load = (key: string, side: Side) => {
  const { pgn, review } = fixtures[key];
  const game = metaFromPgn(pgn);
  return { game, review, side, moments: reviewMoments(review, buildLesson(review, side, game.result)) };
};

describe("the game's picture", () => {
  it("shows your best move", () => {
    const { game, review, moments, side } = load("legal", "w");
    expect(gameCard(game, review, moments, side)).toMatchObject({
      title: "5.Nxe5!!",
      line: "A sound sacrifice",
      foot: "White beat Black",
      last: ["f3", "e5"],
      badge: { square: "e5", cls: "brilliant" },
      flipped: false,
    });
  });

  it("shows the end when no move of yours stood out", () => {
    const { game, review, moments, side } = load("legal", "b");
    const card = gameCard(game, review, moments, side);
    expect(card).toMatchObject({ title: "Checkmate", line: "Philidor Defense", flipped: true });
    expect(card.badge).toBeUndefined();
    const hikaru = load("hikaru", "b");
    expect(gameCard(hikaru.game, hikaru.review, [], "b").title).toBe("43 moves");
  });
});

describe("find the move", () => {
  it("asks without giving the answer, in every sample game", () => {
    for (const key of Object.keys(fixtures))
      for (const side of ["w", "b"] as const) {
        const { game, review, moments } = load(key, side);
        for (const m of moments) {
          const card = findCard(game, review, m, side, true, true);
          expect(card.fen).toBe(m.fen);
          expect(card.badge).toBeUndefined();
          expect(namesAnswer(card.line!, m)).toBe(false);
          if (m.kind === "highlight") expect(card.line).not.toContain(m.played.san);
        }
      }
  });

  it("says how you stood", () => {
    const { game, review, moments, side } = load("club", "b");
    const threw = moments.find((m) => m.ply === 36)!;
    expect(findCard(game, review, threw, side, true, false)).toMatchObject({
      title: "Black to move",
      line: "I was winning here and played 18…Rxh2+. What’s better?",
      foot: "From my game",
      flipped: true,
      last: ["g1", "g2"],
    });
    expect(findCard(game, review, threw, side, false, true)).toMatchObject({ line: "Black was winning here and played 18…Rxh2+. What’s better?", foot: "White vs Black" });
  });

  it("takes every move about as good as the best, and no other", () => {
    const line = (uci: string, cp?: number, mate?: number) => ({ pv: [uci], cp, mate, depth: 12 });
    expect(goodMoves([line("d8h4", 500), line("a7a6", 460), line("h2h8", 20)])).toEqual(["d8h4", "a7a6"]);
    expect(goodMoves([line("a1a8", undefined, 2), line("b1b8", undefined, -1)])).toEqual(["a1a8"]);
    const every = [line("a7a6", 480), line("b7b6", 470), line("d8h4", 465), line("h2h8", 10)];
    expect(findPuzzle("x", "fen", undefined, [line("d8h4", 500), line("a7a6", 460)], every)).toMatchObject({ line: ["d8h4"], alsoFirst: ["a7a6", "b7b6"] });
    expect(findPuzzle("x", "fen", undefined, [])).toBeUndefined();
  });
});

describe("what goes out", () => {
  const { game } = load("hikaru", "w");

  it("puts your name for “You”", () => {
    const g: GameMeta = { ...game, source: "matewise", id: "play-1", white: "You", black: "Rookie", you: "w" };
    expect(forSharing(g, { names: true, me: "maya_k" }).white).toBe("maya_k");
    expect(forSharing(g, { names: true }).white).toBe("White");
    expect(whoWon(forSharing(g, { names: true, me: "maya_k" }))).toBe("maya_k beat Rookie");
  });

  it("leaves no trace of the players when names are off", () => {
    const hidden = forSharing(game, { names: false });
    const back = unpackGame(packGame(hidden)).game;
    for (const text of [sharedPgn(hidden), JSON.stringify(back)]) {
      expect(text).not.toMatch(/hikaru|federer|3461|2900|188867542648|chess\.com/i);
    }
    expect(back.pgn).toContain("43. Nb5+");
  });

  it("copies the moves without clock times", () => {
    const pgn = sharedPgn(game);
    expect(pgn).toContain('[White "Hikaru"]');
    expect(pgn).toContain("1. e4 c5 2. Nf3");
    expect(pgn).not.toContain("%clk");
  });
});
