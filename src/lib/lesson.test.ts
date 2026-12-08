import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import { acceptsMove } from "./analysis";
import { buildLesson, evalSymbol } from "./lesson";
import fixtures from "./__fixtures__/reviews.json";
import type { Review, Side } from "./types";

// Reviews made with Stockfish 19 at the phone's depths (scripts/make-review-fixtures.mts).
const games = fixtures as unknown as Record<string, { pgn: string; review: Review }>;
const lesson = (name: string, side: Side) => {
  const { pgn, review } = games[name];
  return buildLesson(review, side, /\[Result "([^"]+)"\]/.exec(pgn)![1]);
};

describe("evalSymbol", () => {
  it("uses chess-book symbols", () => {
    expect(evalSymbol({ cp: 10 })).toBe("=");
    expect(evalSymbol({ cp: 60 })).toBe("⩲");
    expect(evalSymbol({ cp: -150 })).toBe("∓");
    expect(evalSymbol({ cp: 400 })).toBe("+−");
    expect(evalSymbol({ mate: -3 })).toBe("−+");
  });
});

describe("buildLesson", () => {
  it("finds the knight fork that decided Hikaru's game, for Black", () => {
    const l = lesson("hikaru", "b");
    expect(l.result).toBe("lost");
    expect(l.takeaway.theme).toBe("fork");
    const tp = l.turningPoints.find((t) => t.label === "42…Bxd5")!;
    expect(tp.mark).toBe("??");
    expect(tp.note).toContain("forks your king and your rook");
  });

  it("turns a clean game into its best moments", () => {
    const l = lesson("legal", "w");
    expect(l.takeaway.theme).toBe("clean");
    expect(l.turningPoints.map((t) => `${t.label}${t.mark}`)).toContain("5.Nxe5!!");
    expect(l.turningPoints.every((t) => t.kind === "highlight" && t.answer?.uci === t.played.uci)).toBe(true);
  });

  it("names loose pieces in the Blackburne Shilling trap", () => {
    const l = lesson("blackburne", "w");
    expect(l.takeaway.theme).toBe("loose-piece");
    expect(l.title).toBe("Loose pieces decided this game");
  });

  for (const name of Object.keys(games)) {
    for (const side of ["w", "b"] as const) {
      it(`${name} as ${side}: puzzles are solvable and chapters cover the game`, () => {
        const l = lesson(name, side);
        const { review } = games[name];
        for (const t of l.turningPoints) {
          expect(new Chess(t.fen).turn()).toBe(side);
          expect(t.answer).toBeDefined();
          if (t.kind === "mistake") expect(acceptsMove(review.evals[t.ply - 1], t.answer!.uci)).toBe(true);
          expect(t.answer!.uci).not.toBe(t.kind === "mistake" ? t.played.uci : "");
        }
        expect(l.chapters[0].fromMove).toBe(1);
        expect(l.chapters.at(-1)!.toMove).toBe(Math.ceil(review.moves.length / 2));
        expect(l.title.length).toBeGreaterThan(0);
      });
    }
  }
});
