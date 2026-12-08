import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import { CONCEPTS, conceptFor, getConcept } from "./concepts";
import { buildLesson } from "./lesson";
import { findPattern, summarize, upsertSummary, type GameSummary } from "./pattern";
import { features, type Theme } from "./positional";
import { exampleFor, puzzlesFor } from "./puzzle-bank";
import { fromLichess, fromTurningPoint, judge, LICHESS_THEMES, solution } from "./practice";
import { addCards, dayAfter, deckStatus, newCard, schedule, whenDue } from "./srs";
import fixtures from "./__fixtures__/reviews.json";
import type { Review, Side } from "./types";

const THEMES = Object.keys(LICHESS_THEMES) as Theme[];
const games = fixtures as unknown as Record<string, { pgn: string; review: Review }>;
const lessonOf = (name: string, side: Side) => {
  const { pgn, review } = games[name];
  return buildLesson(review, side, /\[Result "([^"]+)"\]/.exec(pgn)![1]);
};

describe("puzzle bank", () => {
  it("has 40 playable puzzles per theme, easiest first", () => {
    for (const theme of THEMES) {
      const ps = puzzlesFor(theme);
      expect(ps.length, theme).toBe(40);
      expect(ps[0].rating!).toBeLessThanOrEqual(ps.at(-1)!.rating!);
      for (const p of ps) {
        expect(p.line.length % 2, p.id).toBe(1); // ends on the solver's move
        expect(() => solution(p), p.id).not.toThrow();
      }
    }
  });

  it("turns a Lichess puzzle into the position after the opponent's move", () => {
    const p = fromLichess({ id: "x", fen: "5rk1/6pp/3Np3/p3P3/8/P1Q1b3/1PP2qPP/3R2K1 w - - 0 26", moves: "g1h1 f2f1 d1f1 f8f1" });
    expect(p.lastMove).toBe("g1h1");
    expect(p.fen.split(" ")[1]).toBe("b");
    expect(p.line).toEqual(["f2f1", "d1f1", "f8f1"]);
  });
});

describe("judge", () => {
  const p = fromLichess({ id: "x", fen: "5rk1/6pp/3Np3/p3P3/8/P1Q1b3/1PP2qPP/3R2K1 w - - 0 26", moves: "g1h1 f2f1 d1f1 f8f1" });
  it("plays the reply after a right move and finishes on the last one", () => {
    expect(judge(p, 0, p.fen, "f2f1")).toEqual({ ok: true, done: false, reply: "d1f1" });
    const [, , last] = solution(p);
    expect(judge(p, 2, last.before, "f8f1")).toEqual({ ok: true, done: true, reply: undefined });
    expect(judge(p, 0, p.fen, "e3f4").ok).toBe(false);
  });

  it("accepts any mate when the answer mates", () => {
    // Back rank: Ra8# is the line, Re8# mates too. Rb1 doesn't.
    const fen = "6k1/5ppp/8/8/8/8/8/R3R1K1 w - - 0 1";
    const mate = { id: "m", fen, line: ["a1a8"] };
    expect(judge(mate, 0, fen, "e1e8")).toEqual({ ok: true, done: true });
    expect(judge(mate, 0, fen, "a1b1").ok).toBe(false);
  });

  it("turns a turning point into a one-move puzzle", () => {
    const { review } = games.hikaru;
    const tp = lessonOf("hikaru", "b").turningPoints.find((t) => t.label === "42…Bxd5")!;
    const p = fromTurningPoint("g:b:84", tp, review.evals[tp.ply - 1])!;
    expect(p.line).toEqual([tp.answer!.uci]);
    expect(judge(p, 0, p.fen, tp.answer!.uci)).toMatchObject({ ok: true, done: true });
    expect(judge(p, 0, p.fen, tp.played.uci).ok).toBe(false);
  });
});

describe("concepts", () => {
  it("has about 30 concepts with unique ids, and one for every lesson theme", () => {
    expect(CONCEPTS.length).toBeGreaterThanOrEqual(30);
    expect(new Set(CONCEPTS.map((c) => c.id)).size).toBe(CONCEPTS.length);
    for (const t of THEMES) expect(conceptFor(t).theme, t).toBe(t);
  });

  it("finds a bundled puzzle for every tactic example", () => {
    for (const c of CONCEPTS) {
      if (c.example && "puzzleTag" in c.example) expect(exampleFor(c.example.puzzleTag), c.id).toBeDefined();
    }
  });

  it("hand-built examples are legal and show what they say", () => {
    for (const c of CONCEPTS) {
      if (c.example && "fen" in c.example) {
        const chess = new Chess(c.example.fen); // throws on a bad FEN
        for (const s of c.example.squares ?? []) expect(s, c.id).toMatch(/^[a-h][1-8]$/);
        expect(chess.moves().length, c.id).toBeGreaterThan(0);
      }
    }
    const fen = (id: string) => (getConcept(id)!.example as { fen: string }).fen;
    expect(features(fen("castle-early"), "w").castled).toBe(true);
    expect(features(fen("pawn-shield"), "w").shield).toBeLessThan(features(fen("pawn-shield"), "b").shield);
    expect(features(fen("open-files-king"), "w").openNearKing).toContain("g");
    expect(features(fen("isolated-pawn"), "w").isolated).toEqual(["d4"]);
    expect(features(fen("isolated-pawn"), "b").isolated).toEqual([]);
    expect(features(fen("doubled-pawns"), "w").doubled).toEqual(["c"]);
    expect(features(fen("passed-pawns"), "w").passed).toEqual(["b5"]);
    expect(features(fen("development"), "w").undeveloped).toBe(4);
    expect(features(fen("outposts"), "w").outposts).toEqual([{ square: "d5", piece: "n" }]);
    expect(features(fen("open-files"), "w").rookFiles).toContainEqual({ square: "c1", file: "c", open: true });
    expect(features(fen("open-files"), "b").rookFiles).toEqual([]);
    expect(features(fen("bishop-pair"), "w").bishopPair).toBe(true);
    expect(features(fen("active-king"), "b").kingCentre!).toBeLessThan(features(fen("active-king"), "w").kingCentre!);
    expect(features(fen("rook-behind-passer"), "w").passed).toEqual(["a5"]);
  });
});

describe("spaced repetition", () => {
  const now = new Date(2026, 11, 7, 20, 0).getTime();
  const fields = { id: "g:b:52", puzzle: { id: "p", fen: "8/8/8/8/8/8/8/8 w - - 0 1", line: ["a1a2"] }, label: "26…e5?", game: "test" };

  it("schedules by local day: first try waits 3 days, a miss comes back tomorrow", () => {
    expect(newCard(fields, "first-try", now).due).toBe(new Date(2026, 11, 10).getTime());
    expect(newCard(fields, "revealed", now).due).toBe(new Date(2026, 11, 8).getTime());
    expect(whenDue(dayAfter(now, 1), now)).toBe("tomorrow");
  });

  it("climbs a box per first-try solve and drops to the start after a miss", () => {
    let c = newCard(fields, "first-try", now);
    c = schedule(c, "first-try", c.due);
    expect(c.box).toBe(2);
    expect(c.due).toBe(new Date(2026, 11, 17).getTime());
    c = schedule(c, "solved", c.due);
    expect(c).toMatchObject({ box: 0, lapses: 1, reps: 3 });
  });

  it("doesn't reset a card when the lesson is replayed", () => {
    const old = schedule(newCard(fields, "first-try", now), "first-try", now);
    const deck = addCards([old], [newCard(fields, "revealed", now)]);
    expect(deck).toEqual([old]);
    const { due, next } = deckStatus(deck, now);
    expect(due).toEqual([]);
    expect(next).toBe(old.due);
  });
});

describe("your pattern", () => {
  const g = (id: string, day: number, slips: [Theme, number][]): GameSummary => ({
    gameId: id,
    endTime: day * 86_400_000,
    side: "w",
    title: id,
    slips: slips.map(([theme, loss]) => ({ theme, loss })),
  });

  it("waits for three games", () => {
    expect(findPattern([g("a", 1, [["fork", 30]])])).toEqual({ ready: false, need: 2 });
  });

  it("names the theme that cost the most across at least two games", () => {
    const p = findPattern([
      g("a", 1, [["fork", 60]]), // one big fork: not a pattern on its own
      g("b", 2, [["loose-piece", 20], ["loose-piece", 10]]),
      g("c", 3, [["loose-piece", 25], ["pawns", 5]]),
    ]);
    expect(p).toEqual({ ready: true, theme: "loose-piece", games: 2, of: 3, slips: 3, loss: 55 });
  });

  it("summarizes a real lesson, one summary per game", () => {
    const s = summarize("hikaru", 1, lessonOf("hikaru", "b"));
    expect(s.slips.some((x) => x.theme === "fork")).toBe(true);
    const list = upsertSummary(upsertSummary([], s), { ...s, side: "w" });
    expect(list).toHaveLength(1);
    expect(list[0].side).toBe("w");
  });
});
