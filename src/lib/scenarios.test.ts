import { describe, expect, test } from "vitest";
import fixtures from "./__fixtures__/reviews.json";
import { scenarios, standing } from "./scenarios";
import type { Review } from "./types";

const games = fixtures as unknown as Record<string, { pgn: string; review: Review }>;
const flagged = Object.values(games).flatMap(({ review }) =>
  review.moves.filter((m) => ["inaccuracy", "mistake", "blunder"].includes(m.cls)).map((m) => ({ review, m })),
);

describe("scenarios", () => {
  test("the fixtures have flagged moves to test on", () => {
    expect(flagged.length).toBeGreaterThan(10);
  });

  test("every flagged move gets what it runs into, starting with the move itself", () => {
    for (const { review, m } of flagged) {
      const s = scenarios(review, m, m.color);
      const played = s.find((x) => x.kind === "played");
      expect(played, `${m.ply} ${m.san}`).toBeDefined();
      expect(played!.moves[0].san).toBe(m.san);
      expect(played!.text.startsWith(m.color === "w" ? `${Math.ceil(m.ply / 2)}.${m.san}` : `${Math.ceil(m.ply / 2)}…${m.san}`)).toBe(true);
      expect(played!.moves.length).toBeLessThanOrEqual(7);
    }
  });

  test("the better line starts with the best move", () => {
    for (const { review, m } of flagged) {
      const better = scenarios(review, m).find((x) => x.kind === "better");
      if (m.bestSan && m.bestSan !== m.san) expect(better?.moves[0].san).toBe(m.bestSan);
      else expect(better).toBeUndefined();
    }
  });

  test("a threat line is the other side's move, numbered as their move", () => {
    const withThreat = flagged.flatMap(({ review, m }) => scenarios(review, m, m.color).filter((x) => x.kind === "threat").map((t) => ({ m, t })));
    expect(withThreat.length).toBeGreaterThan(0);
    for (const { m, t } of withThreat) {
      expect(t.title).toBe("What they were threatening");
      expect(t.start.split(" ")[1]).toBe(m.color === "w" ? "b" : "w");
      expect(t.text).toContain(m.color === "w" ? "…" : ".");
    }
  });

  test("good moves have no scenarios", () => {
    const { review } = Object.values(games)[0];
    const good = review.moves.find((m) => m.cls === "best" || m.cls === "good")!;
    expect(scenarios(review, good)).toEqual([]);
  });
});

describe("standing", () => {
  test("from your side", () => {
    expect(standing(90, "w", "w")).toBe("you're winning");
    expect(standing(10, "w", "w")).toBe("you're losing");
    expect(standing(50, "w", "w")).toBe("it's about level");
    expect(standing(10, "b", "w")).toBe("you're winning");
  });
  test("for someone else's game", () => {
    expect(standing(90, "w")).toBe("White is winning");
    expect(standing(30, "w")).toBe("Black is better");
  });
});
