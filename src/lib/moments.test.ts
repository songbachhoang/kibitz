import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";
import fixtures from "./__fixtures__/reviews.json";
import { buildLesson } from "./lesson";
import { judgeTry, namesAnswer, namesMove, nudge, plainLabel, plainTakeaway, prompt, reviewMoments, story, swing, worksToo, type Moment } from "./moments";
import { isReplayed, openReview, recordMoment, summarize, type GameSummary } from "./pattern";
import type { Review, Side } from "./types";

const games = fixtures as unknown as Record<string, { pgn: string; review: Review }>;
const SIDES: Side[] = ["w", "b"];
function open(name: string, side: Side, beginner = false) {
  const { pgn, review } = games[name];
  const lesson = buildLesson(review, side, /\[Result "([^"]+)"\]/.exec(pgn)![1]);
  return { review, lesson, moments: reviewMoments(review, lesson, beginner) };
}
const labels = (ms: Moment[]) => ms.map((m) => m.label);
const all = Object.keys(games).flatMap((name) => SIDES.map((side) => ({ name, side })));

describe("reviewMoments", () => {
  it("has the mistakes that changed the game, then your best move", () => {
    const { moments } = open("club", "b");
    expect(labels(moments)).toEqual(["15…g4", "18…Rxh2+", "20…Qxg4+", "17…hxg2"]);
    expect(moments.at(-1)!.kind).toBe("highlight");
  });

  it("keeps a slip in a lost position only when they let you off", () => {
    const { review, moments } = open("club", "b");
    const m = moments.find((x) => x.label === "20…Qxg4+")!;
    expect(m.escaped).toEqual({ played: "21.Kh1", missed: "21.Qxg4" });
    // The same slip, punished: the game was already lost, so it changes nothing.
    const moves = review.moves.map((x) => (x.ply === m.ply + 1 ? { ...x, cls: "best" as const } : x));
    const punished = { ...review, moves };
    expect(labels(reviewMoments(punished, buildLesson(punished, "b", "0-1")))).not.toContain("20…Qxg4+");
  });

  it("has only good moves for a clean game", () => {
    expect(open("legal", "w").moments.every((m) => m.kind === "highlight")).toBe(true);
  });

  it("is never more than four, one per move, and fewer for beginners", () => {
    for (const { name, side } of all) {
      const { moments } = open(name, side);
      expect(moments.length).toBeLessThanOrEqual(4);
      expect(new Set(moments.map((m) => m.ply)).size).toBe(moments.length);
      expect(open(name, side, true).moments.filter((m) => m.kind === "mistake").length).toBeLessThanOrEqual(2);
    }
  });

  it("never gives the answer away before you try", () => {
    for (const { name, side } of all) {
      const { review, lesson, moments } = open(name, side);
      for (const m of moments) for (const said of [swing(m), prompt(m), nudge(m)]) expect(namesMove(said, m.answer!.san)).toBe(false);
      for (const m of moments.filter((x) => x.kind === "mistake")) expect(namesMove(story(review, lesson, moments), m.answer!.san)).toBe(false);
    }
  });
});

describe("for a player just starting", () => {
  it("keeps the clearest mistakes, each with its note in words", () => {
    for (const { name, side } of all) {
      const full = open(name, side).moments.filter((m) => m.kind === "mistake");
      const { moments } = open(name, side, true);
      const mistakes = moments.filter((m) => m.kind === "mistake");
      expect(mistakes.length > 0).toBe(full.length > 0);
      expect(mistakes.map((m) => m.ply)).toEqual(mistakes.map((m) => m.ply).sort((a, b) => a - b));
      for (const m of moments) expect(m.plain).toBeDefined();
    }
  });

  it("ties the takeaway to a moment you just saw", () => {
    for (const { name, side } of all) {
      const { moments } = open(name, side, true);
      const t = plainTakeaway(moments, "clean");
      if (moments.some((m) => m.kind === "mistake")) expect(moments).toContain(t.from);
      else expect(t.from).toBeUndefined();
    }
  });

  it("tells the game and names the moments without notation", () => {
    const { review, lesson, moments } = open("club", "b", true);
    expect(story(review, lesson, moments, undefined, true)).toMatch(/until move \d+\. That one move gave it away\./);
    for (const m of moments) expect(plainLabel(m)).toMatch(/^Move \d+: (pawn|knight|bishop|rook|queen|king|castles) /);
    expect(worksToo("Nxe5", true)).toBe("Knight takes on e5 works too.");
    expect(worksToo("Nxe5")).toBe("Nxe5 works too.");
  });
});

describe("what's said", () => {
  it("doesn't talk about captures when the move wasn't one", () => {
    const m = { kind: "mistake", cls: "blunder", theme: "bad-trade" } as Moment;
    expect(nudge({ ...m, played: { san: "Qh5", uci: "d1h5" } })).not.toMatch(/capture/i);
    expect(nudge({ ...m, played: { san: "Nxe4", uci: "c3e4" } })).toMatch(/Before you capture/);
  });

  it("tells the game in two lines", () => {
    const { review, lesson, moments } = open("club", "b");
    expect(story(review, lesson, moments)).toBe("You came out of the opening about level. You were winning until 18…Rxh2+??. That one move gave it away. You still turned it round and won.");
    expect(story(review, lesson, [], "tomh")).toBe("tomh came out of the opening about level. No mistake of tomh’s changed the game.");
  });

  it("tells what the biggest mistake did, whatever came before it", () => {
    const { review, lesson, moments } = open("club", "b");
    const m = moments.find((x) => x.kind === "mistake")!;
    const told = (winBefore: number, winAfter: number) => story(review, { side: lesson.side, result: "lost" }, [{ ...m, winBefore, winAfter, escaped: undefined }]);
    expect(told(95, 70)).toMatch(/You were winning until .*That one move gave part of it back\.$/);
    expect(told(50, 5)).toMatch(/level until 15…g4\?\.$/);
    expect(told(30, 5)).toMatch(/You were already under pressure when 15…g4\? made it worse\.$/);
    expect(told(50, 40)).toMatch(/The game turned on 15…g4\?\.$/);
  });

  it("says what a mistake did to the game", () => {
    const { moments } = open("club", "b");
    expect(moments.map(swing)).toEqual([
      "Gave some ground in a level game, but they missed it",
      "From winning to worse",
      "From worse to losing, but they missed it",
      "The only good move",
    ]);
  });
});

describe("judgeTry", () => {
  const { review, moments } = open("club", "b");
  const m = moments.find((x) => x.label === "18…Rxh2+")!;
  const before = review.evals[m.ply - 1];
  const after = (uci: string, cp: number, pv: string[] = []) => {
    const c = new Chess(before.fen);
    c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4) });
    return { fen: c.fen(), cp, pv, depth: 14 };
  };

  it("accepts any move that keeps your chances", () => {
    expect(judgeTry(m, before, "e7g5", after("e7g5", before.cp!))).toEqual({ ok: true, message: "Qg5 works too." });
  });

  it("says what a wrong move allows, and the reply to play", () => {
    const v = judgeTry(m, before, m.played.uci, review.evals[m.ply])!;
    expect(v.ok).toBe(false);
    expect(v.message).toMatch(/^That's what you played\. .*19\.Kxh2/);
    expect(v.reply).toBe(review.evals[m.ply].pv[0]);
  });

  it("never accepts the move from the game, however the engine sees it now", () => {
    expect(judgeTry(m, before, m.played.uci, { ...review.evals[m.ply], cp: before.cp })!.ok).toBe(false);
  });

  it("never names the answer in what it says about a wrong move", () => {
    for (const { name, side } of all) {
      const g = open(name, side);
      for (const x of g.moments.filter((y) => y.kind === "mistake")) {
        const v = judgeTry(x, g.review.evals[x.ply - 1], x.played.uci, g.review.evals[x.ply])!;
        expect(namesAnswer(v.message, x), `${name} ${x.label}: ${v.message}`).toBe(false);
      }
    }
  });

  it("holds back a note that names the answer, but not one with the same move later in a line", () => {
    const { review: r, moments: ms } = open("hikaru", "b");
    const said = (label: string) => {
      const x = ms.find((y) => y.label === label)!;
      return judgeTry(x, r.evals[x.ply - 1], x.played.uci, r.evals[x.ply])!.message;
    };
    expect(said("26…e5")).toBe("That's what you played. After 27.Rxb3, it's about level."); // the note: "You missed 26…Rxa3"
    expect(said("42…Bxd5")).toContain("43.Nb5+ forks your king and your rook: after 43…Kd8");
  });

  it("is null for a move that can't be played", () => {
    expect(judgeTry(m, before, "a1a8", before)).toBeNull();
  });
});

describe("replaying a game's moments", () => {
  const { review, lesson, moments } = open("club", "b");
  const plies = moments.map((m) => m.ply);
  const s = summarize("g1", 1, lesson, review);

  it("is done once every moment has been tried", () => {
    let list = openReview([], s, plies);
    expect(isReplayed(list[0])).toBe(false);
    for (const p of plies) {
      expect(isReplayed(list[0])).toBe(false);
      list = recordMoment(list, "g1", p, "solved", plies);
    }
    expect(isReplayed(list[0])).toBe(true);
  });

  it("keeps what you've replayed when the review is opened again, and changes nothing if nothing did", () => {
    const list = recordMoment(openReview([], s, plies), "g1", plies[0], "first-try", plies);
    const again = openReview(list, s, plies);
    expect(again).toBe(list);
    expect(openReview(list, { ...s, title: "New title" }, plies)[0]).toMatchObject({ title: "New title", tried: { [plies[0]]: "first-try" } });
  });

  it("is done when a change of level leaves only moments you've replayed", () => {
    let list = openReview([], s, plies);
    for (const p of plies.slice(0, 2)) list = recordMoment(list, "g1", p, "solved", plies);
    expect(isReplayed(list[0])).toBe(false);
    expect(isReplayed(openReview(list, s, plies.slice(0, 2))[0])).toBe(true);
  });

  it("counts a game with nothing to replay, and one from before moments, as done", () => {
    expect(isReplayed(openReview([], s, [])[0])).toBe(true);
    const old: GameSummary = s;
    expect(isReplayed(old)).toBe(true);
    expect(isReplayed(openReview([old], { ...s, title: "x" }, plies)[0])).toBe(true);
    expect(isReplayed(recordMoment([old], "g1", plies[0], "solved", plies)[0])).toBe(true);
  });
});
