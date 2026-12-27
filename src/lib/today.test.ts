import { describe, expect, test } from "vitest";
import { CHECKED, hasProgress, isDone, planToday, REVIEWED, type TodayInput } from "./today";

const base: TodayInput = {
  level: "improving",
  due: 0,
  unreviewed: [],
  toReplay: [],
  counts: {},
  exits: [],
};

describe("planToday", () => {
  test("improving: due mistakes, then the newest game, then the weak theme", () => {
    const t = planToday({
      ...base,
      due: 7,
      unreviewed: [{ id: "g2", opponent: "Luxeix" }, { id: "g1", opponent: "Old" }],
      pattern: { theme: "fork", topic: "Forks", left: 28 },
      nextTheme: { theme: "pin", topic: "Pins", left: 40 },
      counts: { "theme:fork": 12 },
    });
    expect(t.map((x) => x.id)).toEqual(["due", "review:g2", "theme:fork"]);
    expect(t[0].title).toBe("Replay 5 mistakes that are due");
    expect(t[1].title).toBe("Review your game vs Luxeix");
    expect(t[2].title).toBe("Your weak spot: 5 puzzles on forks");
    expect(t[2].check).toEqual({ kind: "count", key: "theme:fork", from: 12, need: 5 });
  });

  test("fills from the fallbacks when there's nothing due or new", () => {
    const t = planToday({
      ...base,
      toReplay: [{ id: "g9", opponent: "Kim" }],
      nextEndgame: { id: "lucena", title: "The Lucena position" },
      nextTheme: { theme: "pin", topic: "Pins", left: 40 },
    });
    expect(t.map((x) => x.id)).toEqual(["lesson:g9", "endgame:lucena", "theme:pin"]);
  });

  test("the weak theme and the next theme aren't both picked when they're the same", () => {
    const fork = { theme: "fork", topic: "Forks", left: 40 };
    const t = planToday({ ...base, pattern: fork, nextTheme: fork });
    expect(t.map((x) => x.id)).toEqual(["theme:fork"]);
  });

  test("beginner: the path first, then easy puzzles and a basic mate", () => {
    const t = planToday({
      ...base,
      level: "beginner",
      due: 3,
      nextStep: { key: "knight", title: "The knight", href: "/basics/lesson/knight" },
      nextEasy: { set: "win-a-piece", title: "Win a piece", left: 3 },
      nextEndgame: { id: "kq-k", title: "Queen and king" },
    });
    expect(t.map((x) => x.id)).toEqual(["step:knight", "easy:win-a-piece", "endgame:kq-k"]);
    expect(t[1].title).toBe("3 easy puzzles: Win a piece");
    expect(t[2].title).toBe("Checkmate: Queen and king");
  });

  test("a blunder check comes after what's due and the newest game, and is done once a round is", () => {
    const more = { due: 2, unreviewed: [{ id: "g1", opponent: "Kim" }], check: true, pattern: { theme: "fork", topic: "Forks", left: 28 } };
    const t = planToday({ ...base, ...more });
    expect(t.map((x) => x.id)).toEqual(["due", "review:g1", CHECKED]);
    expect(isDone(t[2], { due: 2, reviewed: new Set(), counts: {}, flags: new Set() })).toBe(false);
    expect(isDone(t[2], { due: 2, reviewed: new Set(), counts: {}, flags: new Set([CHECKED]) })).toBe(true);
    expect(planToday({ ...base, ...more, check: false }).map((x) => x.id)).toEqual(["due", "review:g1", "theme:fork"]);
  });

  test("an opening lesson under way comes before the weak theme; a new one waits its turn", () => {
    const o = { id: "italian", step: "branch:giuoco", title: "Italian Game: 3…Bc5: The quiet game", started: true };
    const input = { ...base, pattern: { theme: "fork", topic: "Forks", left: 28 }, nextEndgame: { id: "lucena", title: "Lucena" } };
    const on = planToday({ ...input, nextOpening: o });
    expect(on.map((x) => x.id)).toEqual(["opening:italian:branch:giuoco", "theme:fork", "endgame:lucena"]);
    expect(on[0].href).toBe("/openings/learn/italian?step=branch%3Agiuoco");
    expect(isDone(on[0], { due: 0, reviewed: new Set(), counts: {}, flags: new Set(["opening:italian:branch:giuoco"]) })).toBe(true);
    expect(planToday({ ...input, nextOpening: { ...o, started: false } }).map((x) => x.id)).toEqual(["theme:fork", "opening:italian:branch:giuoco", "endgame:lucena"]);
  });

  test("one opening task a day: the move to change, else practice, else the exit", () => {
    const club = { ...base, level: "club" as const, exits: [{ key: "rnbq k", label: "Caro-Kann, move 6" }], lines: 11 };
    const fix = { key: "a b", title: "Fix your opening: 2…Qf6" };
    expect(planToday({ ...club, fix })[0]).toMatchObject({ id: "linefix:a b", title: fix.title, check: { kind: "flag", key: "linefix:a b" } });
    expect(planToday(club)[0]).toMatchObject({ id: "lines", title: "Practise 8 positions from your openings", minutes: 4 });
    expect(planToday({ ...club, lines: 2 })[0].id).toBe("exit:rnbq k");
    expect(planToday({ ...club, fix }).filter((t) => /^(linefix|lines|exit)/.test(t.id))).toHaveLength(1);
    expect(planToday({ ...club, level: "beginner", lines: 11 }).some((t) => t.id === "lines")).toBe(false);
    expect(planToday({ ...club, level: "beginner", fix }).some((t) => t.id.startsWith("linefix"))).toBe(true);
  });
  test("club: an opening exit first", () => {
    const t = planToday({ ...base, level: "club", due: 2, exits: [{ key: "rnbq k", label: "Caro-Kann, move 6" }], unreviewed: [{ id: "g", opponent: "X" }] });
    expect(t.map((x) => x.id)).toEqual(["exit:rnbq k", "due", "review:g"]);
    expect(t[0].href).toBe("/drill/exit/rnbq%20k");
    expect(t[1].title).toBe("Replay 2 mistakes that are due");
  });

  test("a theme with few puzzles left asks for those, and a finished one is skipped", () => {
    const few = planToday({ ...base, pattern: { theme: "fork", topic: "Forks", left: 2 } });
    expect(few[0].title).toBe("Your weak spot: 2 puzzles on forks");
    expect(few[0].check).toEqual({ kind: "count", key: "theme:fork", from: 0, need: 2 });
    const done = planToday({ ...base, pattern: { theme: "fork", topic: "Forks", left: 0 }, nextTheme: { theme: "pin", topic: "Pins", left: 40 } });
    expect(done.map((x) => x.id)).toEqual(["theme:pin"]);
  });

  test("a path step that is also the next easy set or mate isn't listed twice", () => {
    const t = planToday({
      ...base,
      level: "beginner",
      nextStep: { key: "endgame:queen-mate", title: "King and queen", href: "/endgames/queen-mate" },
      nextEasy: { set: "mate-in-1", title: "Mate in one", left: 40 },
      nextEndgame: { id: "queen-mate", title: "King and queen" },
    });
    expect(t.map((x) => x.id)).toEqual(["step:endgame:queen-mate", "easy:mate-in-1"]);
  });

  test("nothing to suggest gives an empty day", () => {
    expect(planToday(base)).toEqual([]);
  });
});

describe("isDone", () => {
  const [due, review, theme] = planToday({
    ...base,
    due: 7,
    unreviewed: [{ id: "g2", opponent: "L" }],
    pattern: { theme: "fork", topic: "Forks", left: 28 },
    counts: { "theme:fork": 12 },
  });
  const state = { due: 7, reviewed: new Set<string>(), counts: { "theme:fork": 12 }, flags: new Set<string>() };

  test("nothing done at the start", () => {
    expect([due, review, theme].map((t) => isDone(t, state))).toEqual([false, false, false]);
  });

  test("each ticks when its ask has happened", () => {
    const after = { due: 2, reviewed: new Set(["g2"]), counts: { "theme:fork": 17 }, flags: new Set<string>() };
    expect([due, review, theme].map((t) => isDone(t, after))).toEqual([true, true, true]);
    expect(isDone(theme, { ...after, counts: { "theme:fork": 16 } })).toBe(false);
  });

  test("ticks the review when you reviewed another of your games instead", () => {
    const other = { ...state, reviewed: new Set(["g7"]), flags: new Set([REVIEWED]) };
    expect(isDone(review, other)).toBe(true);
    expect(isDone(review, { ...other, flags: new Set<string>() })).toBe(false); // reviewed on another day
    expect(isDone(theme, other)).toBe(false);
  });

  test("part done counts as under way, so the plan keeps its starting points", () => {
    const one = { ...state, due: 6, counts: { "theme:fork": 13 } };
    expect([due, review, theme].map((t) => isDone(t, one))).toEqual([false, false, false]);
    expect([due, review, theme].map((t) => hasProgress(t, one))).toEqual([true, false, true]);
    expect([due, review, theme].map((t) => hasProgress(t, state))).toEqual([false, false, false]);
  });

  test("flags", () => {
    const [step] = planToday({ ...base, level: "beginner", nextStep: { key: "knight", title: "The knight", href: "/x" } });
    expect(isDone(step, { ...state, flags: new Set(["knight"]) })).toBe(true);
  });
});
