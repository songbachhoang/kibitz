import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";
import { bookChoice, BOTS, botMove, chooseLine, eloDepth, firstBot, getBot } from "./bots";
import { START_FEN } from "./openings";
import type { Engine, EngineLine, SearchOptions } from "./uci";

const line = (uci: string, cp?: number, mate?: number): EngineLine => ({ pv: [uci], depth: 3, cp, mate });
/** Numbers from 0 to 1, the same ones every time. */
function seeded(seed = 1) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}
/** An engine that answers with these lines and keeps what it was asked. */
function fake(lines: EngineLine[]) {
  const asked: { fen: string; depth: number; ms?: number; opts?: SearchOptions }[] = [];
  const engine = {
    analyse: async (fen: string, depth: number, ms?: number, opts?: SearchOptions) => {
      asked.push({ fen, depth, ms, opts });
      return { lines, best: lines[0]?.pv[0] };
    },
  } as unknown as Engine;
  return { engine, asked };
}

describe("the bots", () => {
  it("go from easy to hard, each with its own id", () => {
    const ratings = BOTS.filter((b) => b.rating).map((b) => b.rating!);
    expect(ratings).toEqual([...ratings].sort((a, b) => a - b));
    expect(new Set(BOTS.map((b) => b.id)).size).toBe(BOTS.length);
    expect(BOTS.at(-1)!.how).toBe("full");
  });

  it("only asks Stockfish for a rating it can play at", () => {
    for (const b of BOTS) if (typeof b.how === "object" && "elo" in b.how) expect(b.how.elo).toBeGreaterThanOrEqual(1320);
  });

  it("searches deeper the higher the rating", () => {
    expect(eloDepth(1500)).toBeLessThan(eloDepth(1800));
    expect(eloDepth(2100)).toBeLessThan(eloDepth(2500));
  });
});

describe("firstBot", () => {
  it("is the strongest bot below your rating", () => {
    expect(firstBot("club", { site: "chesscom", rating: 1350 }).id).toBe("1200");
    expect(firstBot("club", { site: "chesscom", rating: 3410 }).id).toBe("2500");
  });
  it("counts a Lichess rating as the lower one it would be on Chess.com", () => {
    expect(firstBot("club", { site: "lichess", rating: 1700 }).id).toBe("1200");
  });
  it("never goes below the easiest", () => {
    expect(firstBot("beginner", { site: "chesscom", rating: 250 }).id).toBe("400");
  });
  it("follows the level when there's no rating", () => {
    expect(firstBot("beginner").id).toBe("400");
    expect(getBot(firstBot("club").id)).toBeDefined();
  });
});

describe("chooseLine", () => {
  const lines = [line("e2e4", 40), line("a2a3", 0), line("g2g4", -300)];
  const share = (spread: number, uci: string) => {
    const r = seeded(7);
    return Array.from({ length: 2000 }, () => chooseLine(lines, spread, r)).filter((u) => u === uci).length / 2000;
  };
  it("plays better moves more often, and a forgiving bot blunders more", () => {
    expect(share(100, "e2e4")).toBeGreaterThan(share(100, "a2a3"));
    expect(share(180, "g2g4")).toBeGreaterThan(share(60, "g2g4"));
  });
  it("counts a mate as the best move, and being mated as the worst", () => {
    const r = seeded(3);
    const picks = Array.from({ length: 200 }, () => chooseLine([line("a", undefined, 1), line("b", 100), line("c", undefined, -1)], 100, r));
    expect(picks.filter((p) => p === "a").length).toBeGreaterThan(195);
    expect(picks).not.toContain("c");
  });
  it("has no move without lines", () => expect(chooseLine([], 100, Math.random)).toBeUndefined());
});

describe("botMove", () => {
  it("opens with a legal book move and doesn't ask the engine", async () => {
    const { engine, asked } = fake([]);
    const uci = await botMove(engine, getBot("1500")!, { start: START_FEN, moves: ["e2e4"], random: seeded() });
    const c = new Chess();
    c.move("e4");
    expect(c.moves({ verbose: true }).map((m) => m.lan)).toContain(uci);
    expect(asked).toHaveLength(0);
  });

  it("answers a lesson's opening from the book, even the easiest bot", async () => {
    const { engine, asked } = fake([line("a2a4", 0)]);
    const petrov = ["e2e4", "e7e5", "g1f3", "g8f6"];
    const uci = await botMove(engine, getBot("400")!, { start: START_FEN, moves: petrov, given: 4, random: seeded() });
    expect(["f3e5", "d2d4", "b1c3", "f1c4", "d2d3"]).toContain(uci);
    expect(asked).toHaveLength(0);
    await botMove(engine, getBot("400")!, { start: START_FEN, moves: petrov, random: seeded() });
    expect(asked).toHaveLength(1);
  });

  const LATE = "8/5k2/8/8/8/3K4/4P3/8 w - - 0 50";
  it("limits Stockfish to the bot's rating and passes the moves so far", async () => {
    const { engine, asked } = fake([line("e3e4", 100)]);
    await botMove(engine, getBot("1500")!, { start: LATE, moves: ["e2e3", "f7e7"], random: seeded() });
    expect(asked[0]).toMatchObject({ fen: LATE, opts: { elo: 1500, moves: ["e2e3", "f7e7"] } });
  });
  it("looks at every legal move for an easy bot", async () => {
    const { engine, asked } = fake([line("e2e4", 100)]);
    expect(await botMove(engine, getBot("400")!, { start: LATE, moves: [], random: seeded() })).toBe("e2e4");
    expect(asked[0].opts?.multiPv).toBe(new Chess(LATE).moves().length);
    expect(asked[0].opts?.elo).toBeUndefined();
  });
  it("has no move once the game is over", async () => {
    const { engine } = fake([line("a1a2", 0)]);
    expect(await botMove(engine, getBot("400")!, { start: "R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1", moves: [] })).toBeUndefined();
  });
});

it("bookChoice runs out when the book does", () => {
  expect(bookChoice(START_FEN, seeded())).toBeDefined();
  expect(bookChoice("8/5k2/8/8/8/3K4/4P3/8 w - - 0 50", seeded())).toBeUndefined();
});
