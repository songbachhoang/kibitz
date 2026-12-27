import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import fixtures from "./__fixtures__/reviews.json";
import { parseLichessNdjson } from "./importers";
import { buildLesson } from "./lesson";
import { LESSONS } from "./opening-lessons";
import {
  accuracyChange,
  addMonths,
  bestGame,
  bestMoment,
  buildReport,
  choiceMove,
  choices,
  choiceSpot,
  choiceTitle,
  costMoment,
  costText,
  digest,
  keepGames,
  monthCost,
  monthGame,
  monthName,
  monthOf,
  monthStart,
  openingToLearn,
  reportMonths,
  reportPages,
  teaser,
  wentText,
  whereText,
  type Digest,
  type MonthGame,
} from "./report";
import type { GameMeta, Review, Side } from "./types";

const at = (m: number, d: number, h = 12) => new Date(2026, m - 1, d, h).getTime();
let n = 0;
const game = (more: Partial<MonthGame> = {}): MonthGame => ({ id: `g${++n}`, end: at(12, 10), source: "chesscom", timeClass: "rapid", side: "w", out: "win", ...more });
const some = (count: number, more: Partial<MonthGame>) => Array.from({ length: count }, () => game(more));
const report = (games: MonthGame[], digests: Digest[] = [], beginner = false) => buildReport({ month: "2026-12", beginner, games, digests, days: ["2026-11-30", "2026-12-01", "2026-12-05"] });
const dig = (more: Partial<Digest> = {}): Digest => ({ id: `d${++n}`, end: at(12, 10), side: "w", slips: [], topics: [], ...more });

describe("months", () => {
  it("go by the phone's own time", () => {
    expect(monthOf(at(12, 1, 0))).toBe("2026-12");
    expect(monthOf(at(12, 1, 0) - 1)).toBe("2026-11");
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
    expect(monthStart("2026-12", 1)).toBe(new Date(2027, 0, 1).getTime());
    expect(monthName("2026-12")).toBe("December");
  });
  it("lists the past months with games or training, newest first", () => {
    expect(reportMonths([at(12, 2), at(10, 1)], ["2026-11-03", "bad"], at(12, 26))).toEqual(["2026-11", "2026-10"]);
  });
});

describe("the month's numbers", () => {
  it("rating runs from the end of last month to the end of this one, in what you play most", () => {
    const r = report([
      game({ end: at(11, 20), after: 947 }),
      game({ end: at(11, 28), after: 700, timeClass: "blitz" }),
      ...[960, 955, 1006].map((after, i) => game({ end: at(12, 3 + i), after, out: i === 1 ? "loss" : "win" })),
      game({ end: at(12, 9), after: 720, timeClass: "blitz", out: "draw" }),
    ]);
    expect(r.rating).toEqual({ source: "chesscom", timeClass: "rapid", games: 3, win: 2, draw: 0, loss: 1, from: 947, to: 1006, line: [947, 960, 955, 1006] });
    expect([r.games, r.win, r.draw, r.loss, r.played, r.trained]).toEqual([4, 2, 1, 1, 4, 2]);
  });

  it("reads Lichess's rating before a game and the change in its PGN", () => {
    const [g] = parseLichessNdjson(readFileSync(new URL("./__fixtures__/lichess-games.ndjson", import.meta.url), "utf8"));
    const m = monthGame(g, "b");
    const diff = Number(/BlackRatingDiff "([^"]+)"/.exec(g.pgn)?.[1] ?? 0);
    expect(m).toMatchObject({ before: g.blackElo, after: g.blackElo! + diff, out: "win" });
    expect(report([{ ...m, end: at(12, 3) }, { ...m, end: at(12, 4) }]).rating!.from).toBe(g.blackElo);
  });

  it("leaves bot games out once there are real ones, and calls a month with under five games quiet", () => {
    const bots = some(6, { source: "matewise", timeClass: undefined });
    expect(report([...bots, ...some(2, {})])).toMatchObject({ games: 2, quiet: true });
    expect(report(bots)).toMatchObject({ games: 6, quiet: false, rating: undefined, openings: [] });
    expect(report([])).toMatchObject({ games: 0, quiet: true, cost: { ready: false, reviewed: 0 } });
  });

  it("keeps the month and the last game of each kind before it", () => {
    const old = [game({ end: at(11, 3), after: 1 }), game({ end: at(11, 9), after: 2 }), game({ end: at(11, 5), after: 3, timeClass: "blitz" })];
    const now = game({ end: at(12, 2) });
    expect(keepGames([...old, now, game({ end: monthStart("2026-12", 1) })], "2026-12").map((g) => g.after)).toEqual([3, 2, undefined]);
  });

  it("calls accuracy the same unless the change is more than luck", () => {
    expect(accuracyChange([60, 90, 75, 70, 80], [55, 85, 72, 68, 78])).toEqual({ value: 75, games: 5, change: "same" });
    expect(accuracyChange([84, 85, 86, 85, 85], [70, 71, 70, 69, 70])).toMatchObject({ change: "up" });
    expect(accuracyChange([70, 71, 70, 69, 70], [84, 85, 86, 85, 85])).toMatchObject({ change: "down" });
    expect(accuracyChange([80, 80, 80, 80], [50, 50, 50, 50, 50])).toEqual({ value: 80, games: 4 });
    expect(accuracyChange([], [50])).toBeUndefined();
  });
});

describe("the words", () => {
  const rated = (from: number, to: number) => report([game({ end: at(11, 20), after: from }), ...some(5, { after: from }), game({ end: at(12, 20), after: to, out: "loss" })]);
  it("say it as plainly when the rating fell", () => {
    expect(wentText(rated(947, 1006))).toMatchObject({ title: "Your rapid rating went up", big: "+59", detail: "947 to 1006 in 6 games", days: "2 days played, 2 days trained" });
    expect(wentText(rated(1006, 947))).toMatchObject({ title: "Your rapid rating went down", big: "−59" });
    expect(wentText(rated(900, 900))).toMatchObject({ title: "Your rapid rating stayed the same", big: "900", detail: "after 6 games" });
    expect(wentText(report(some(6, {})))).toMatchObject({ title: "Your December", big: "6", detail: "games played" });
  });
  it("compare accuracy only when there's enough", () => {
    const d = (value: number, m: number) => dig({ end: at(m, 9), accuracy: value });
    const eleven = [70, 71, 70, 69, 70].map((v) => d(v, 11));
    expect(wentText(report([], [d(76, 12)])).accuracy).toBe("Accuracy 76% in 1 reviewed game");
    expect(wentText(report([], [...eleven, ...[70, 72, 71, 70, 69].map((v) => d(v, 12))])).accuracy).toBe("Accuracy 70%, about the same as November");
    expect(wentText(report([], [...eleven, ...[90, 91, 90, 92, 90].map((v) => d(v, 12))])).accuracy).toBe("Accuracy 91%, better than November");
    expect(wentText(report([])).accuracy).toBeUndefined();
  });
  it("a teaser for Home", () => {
    const r = report(some(6, {}), [1, 2, 3, 4, 5].map(() => dig({ slips: [{ theme: "pin", loss: 9 }] })));
    expect(teaser(r, { cls: "brilliant" })).toBe("6 games, one habit to fix and a brilliant move.");
    expect(teaser(report(some(6, {})))).toBe("6 games.");
    expect(teaser(report([]))).toBe("2 days of training.");
  });
  it("where a position is from", () => {
    expect(whereText({ fen: "8/8/8/8/8/8/8/8 w - - 0 28", result: "loss" } as never)).toBe("Move 28, a game you lost");
  });
});

describe("the swipes", () => {
  it("leave out what there's nothing to say on", () => {
    expect(reportPages(report(some(2, {})), true, 9, true)).toEqual(["quiet"]);
    expect(reportPages(report(some(6, {})), false, 4, true)).toEqual(["went", "plan"]);
    expect(reportPages(report(some(6, {})), false, 5, true)).toEqual(["went", "cost", "plan"]);
    expect(reportPages(report(some(6, { moves: "e4 e5" })), true, 5, false)).toEqual(["went", "cost", "best", "openings"]);
  });
});

describe("what cost you most", () => {
  const trade = (loss: number, end = at(12, 10)) => dig({ end, slips: [{ theme: "bad-trade", loss }, { theme: "fork", loss: 5 }], topics: [{ topic: "missed-win", loss }] });
  it("waits for five reviewed games", () => {
    expect(monthCost([1, 2, 3, 4].map((x) => trade(x)), "2026-12", false)).toEqual({ ready: false, reviewed: 4 });
  });
  it("finds the theme, its games dearest first, and whether it was last month's too", () => {
    const now = [10, 40, 20, 30, 25].map((x) => trade(x));
    const c = monthCost(now, "2026-12", false);
    expect(c).toMatchObject({ ready: true, of: 5, again: false, top: { theme: "bad-trade", games: 5, gameIds: [now[1].id, now[3].id, now[4].id, now[2].id, now[0].id] } });
    const both = monthCost([...now, ...[9, 9, 9, 9, 9].map((x) => trade(x, at(11, 9)))], "2026-12", false);
    expect(costText(both as never, "2026-12")).toEqual({ title: "Losing trades cost you the most", detail: "In 5 of your 5 reviewed games. It was November's biggest cost too." });
  });
  it("says it in plain words for a player just starting", () => {
    const c = monthCost([10, 40, 20, 30, 25].map((x) => trade(x)), "2026-12", true);
    expect(costText(c as never, "2026-12")).toEqual({ title: "Chances you didn't take", detail: "In 5 of 5 games you could have won something and missed it." });
  });
  it("one bad game isn't what costs you", () => {
    expect(monthCost([dig({ slips: [{ theme: "pin", loss: 90 }] }), dig(), dig(), dig(), dig()], "2026-12", false)).toEqual({ ready: true, of: 5 });
  });
});

describe("openings", () => {
  const c5 = some(9, { side: "b", moves: "d4 c5 d5 e6 c4 Nf6" }).map((g, i) => ({ ...g, out: i < 7 ? ("win" as const) : ("loss" as const) }));
  const d5 = some(5, { side: "b", moves: "d4 d5 c4 e6 Nc3 Nf6", out: "loss" });
  it("compares the moves you played, and says so when one clearly does better", () => {
    const [c] = choices([...c5, ...d5]);
    expect(c).toEqual({ side: "b", after: ["d4"], options: [{ san: "c5", win: 7, draw: 0, loss: 2 }, { san: "d5", win: 0, draw: 0, loss: 5 }], clear: { play: "c5", not: "d5" } });
    expect([choiceSpot(c), choiceMove(c, "c5"), choiceTitle(c)]).toEqual(["When White starts 1. d4", "1…c5", "Answer 1. d4 with c5, not d5"]);
    expect(choiceTitle(c, true)).toBe("Play pawn to c5, not pawn to d5");
  });
  it("needs five games of each", () => {
    expect(choices([...c5, ...d5.slice(1)])).toEqual([]);
  });
  it("doesn't call a small gap clear", () => {
    const e5 = some(10, { side: "b", moves: "e4 e5 Nf3" }).map((g, i) => ({ ...g, out: i < 5 ? ("win" as const) : ("loss" as const) }));
    const sic = some(20, { side: "b", moves: "e4 c5 Nf3" }).map((g, i) => ({ ...g, out: i < 13 ? ("win" as const) : ("loss" as const) }));
    const [c] = choices([...e5, ...sic]);
    expect(c.clear).toBeUndefined();
    expect(choiceTitle(c)).toBe("How your openings went");
  });
  it("shows what you open with when there's nothing to compare", () => {
    const r = report(some(6, { side: "w", moves: "e4 e5 Nf3 Nc6" }));
    expect(r.openings).toEqual([{ side: "w", after: [], options: [{ san: "e4", win: 6, draw: 0, loss: 0 }] }]);
    expect(choiceSpot(r.openings[0])).toBe("Your first move as White");
  });
  it("offers a lesson only on the moves you play", () => {
    expect(openingToLearn(LESSONS, [...c5, ...d5], choices([...c5, ...d5]))).toBeUndefined(); // the Benoni goes 1…Nf6 2…c5
    const sic = some(6, { side: "b", moves: "e4 c5 Nf3 d6" });
    expect(openingToLearn(LESSONS, sic, report(sic).openings)?.id).toBe("sicilian");
    expect(openingToLearn(LESSONS, some(6, { side: "w", moves: "e4 c5 Nf3 d6" }), report(some(6, { side: "w", moves: "e4 c5" })).openings)).toBeUndefined();
  });
});

describe("moments from real reviews", () => {
  const games = fixtures as unknown as Record<string, { pgn: string; review: Review }>;
  const all = Object.entries(games).flatMap(([name, g]) => (["w", "b"] as Side[]).map((side) => ({ name, side, ...g })));

  it("a digest agrees with the game's lesson", () => {
    for (const { name, side, review, pgn } of all) {
      const lesson = buildLesson(review, side, /\[Result "([^"]+)"\]/.exec(pgn)![1]);
      const d = digest(name, 1, side, review);
      expect(d.slips).toEqual(lesson.slips.map(({ theme, loss }) => ({ theme, loss })));
      expect(d.best?.ply).toBe(lesson.best?.ply);
      expect(d.accuracy ?? null).toBe(review.accuracy[side]);
    }
  });

  it("shows a mistake without naming the better move, and your best move with why", () => {
    let shown = 0;
    for (const { name, side, review, pgn } of all) {
      const lesson = buildLesson(review, side, /\[Result "([^"]+)"\]/.exec(pgn)![1]);
      const d = digest(name, 1, side, review);
      for (const beginner of [false, true])
        for (const s of beginner ? d.topics : d.slips) {
          const m = costMoment(name, review, lesson, "loss", s as never, beginner);
          if (!m) continue;
          shown++;
          expect(m.answer).toBeTruthy();
          expect(` ${m.note} `).not.toContain(` ${m.answer!.san} `);
        }
      if (d.best) {
        const m = bestMoment(name, review, side, "win", false)!;
        expect(m.played.uci).toBe(m.answer!.uci);
        expect(m.note).not.toBe("");
        expect(bestMoment(name, review, side, "win", true)!.note).not.toBe("");
      }
    }
    expect(shown).toBeGreaterThan(5);
  });

  it("the move of the month is a brilliant one before any other", () => {
    const list = [dig({ best: { ply: 3, brilliant: false, win: 99 } }), dig({ best: { ply: 5, brilliant: true, win: 60 } }), dig({ end: at(11, 3), best: { ply: 7, brilliant: true, win: 90 } })];
    expect(bestGame(list, "2026-12")?.best?.ply).toBe(5);
    expect(bestGame([dig()], "2026-12")).toBeUndefined();
  });

  it("a game counts from its own first moves, never from a set position", () => {
    const g: GameMeta = { id: "x", source: "pgn", pgn: '[FEN "8/8/8/8/8/8/8/K1k5 w - - 0 1"]\n\n1. Kb1 *', white: "A", black: "B", result: "*", endTime: 1 };
    expect(monthGame(g, "w").moves).toBeUndefined();
  });
});
