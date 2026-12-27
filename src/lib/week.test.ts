import { describe, expect, it } from "vitest";
import { planToday, type TodayInput } from "./today";
import { behind, daysKey, daysLeft, focusText, goalTitle, isWeek, nextSize, planWeek, refocus, viewWeek, weekStart, type WeekInput } from "./week";

const at = (y: number, m: number, d: number, h = 9) => new Date(y, m - 1, d, h).getTime();
const input = (more: Partial<WeekInput> = {}): WeekInput => ({
  start: "2026-12-28",
  level: "improving",
  focus: { theme: "bad-trade", why: "games" },
  counts: { "theme:bad-trade": 8, reviews: 25, mistakes: 40, opening: 2, days: 100 },
  left: { theme: 32, reviews: 99, mistakes: 12, opening: 50, endgame: 20, days: 7, steps: 30, easy: 100, mate: 3 },
  ...more,
});

describe("the week", () => {
  it("starts on Monday, whatever the day and hour", () => {
    expect(weekStart(at(2026, 12, 28, 0))).toBe("2026-12-28");
    expect(weekStart(at(2027, 1, 3, 23))).toBe("2026-12-28");
    expect(weekStart(at(2027, 1, 4, 0))).toBe("2027-01-04");
    expect([daysLeft(at(2026, 12, 28)), daysLeft(at(2027, 1, 1)), daysLeft(at(2027, 1, 3))]).toEqual([7, 3, 1]);
  });

  it("has four goals, counted from where you are now", () => {
    const w = planWeek(input());
    expect(w.goals.map(goalTitle)).toEqual(["15 puzzles on trades and captures", "Review 3 games", "Replay 5 old mistakes", "One part of an opening lesson"]);
    const v = viewWeek(w, { ...input().counts, "theme:bad-trade": 18, reviews: 29 });
    expect(v.goals.map((g) => [g.count, g.done])).toEqual([[10, false], [3, true], [0, false], [0, false]]);
    expect(v.done).toBe(1);
  });

  it("gives players just starting their path, easy puzzles and a checkmate", () => {
    const w = planWeek(input({ level: "beginner", focus: { topic: "left-hanging" } }));
    expect(w.goals.map(goalTitle)).toEqual(["3 steps on your path", "10 easy puzzles", "Learn a checkmate", "Review 3 games"]);
    expect(focusText(w.focus).title).toBe("What did their move attack?");
  });

  it("leaves out what there's none of, and never asks for more than there is", () => {
    const w = planWeek(input({ left: { theme: 4, opening: 3, days: 7 } }));
    expect(w.goals.map(goalTitle)).toEqual(["4 puzzles on trades and captures", "One part of an opening lesson", "Train on 3 days"]);
    expect(viewWeek(w, { ...input().counts, [daysKey(w.start)]: 1 }).goals[2].count).toBe(1); // a day trained before the plan was made
  });

  it("asks for less when it's made late in the week", () => {
    expect(planWeek(input({ days: 2 })).goals.map((g) => g.target)).toEqual([5, 1, 3, 1]);
  });

  it("follows what you did last week", () => {
    expect(nextSize("theme")).toBe(15);
    expect(nextSize("theme", { target: 15, done: 15 })).toBe(17);
    expect(nextSize("theme", { target: 15, done: 60 })).toBe(30);
    expect(nextSize("theme", { target: 15, done: 14 })).toBe(15); // missed: never above it
    expect(nextSize("theme", { target: 20, done: 6 })).toBe(7);
    expect(nextSize("theme", { target: 15, done: 0 })).toBe(9);
    expect(nextSize("theme", { target: 5, done: 0 })).toBe(5);
    const first = planWeek(input());
    const next = planWeek(input({ start: "2027-01-04", last: first, focus: { theme: "fork" }, counts: { ...input().counts, "theme:bad-trade": 23, "theme:fork": 2, reviews: 25 } }));
    expect(next.goals[0]).toEqual({ kind: "theme", key: "theme:fork", target: 17, from: 2 });
    expect(next.goals[1].target).toBe(2); // no games reviewed
  });

  it("takes the month's focus without losing the other goals' progress", () => {
    const w = planWeek(input());
    const counts = { ...input().counts, "theme:pin": 3, reviews: 27 };
    const r = refocus(w, { theme: "pin", why: "month" }, counts, 37);
    expect(r.goals[0]).toEqual({ kind: "theme", key: "theme:pin", target: 15, from: 3 });
    expect(viewWeek(r, counts).goals[1].count).toBe(2);
    expect(refocus(w, { theme: "bad-trade", why: "month" }, counts, 30)).toBe(w);
    expect(refocus(w, { theme: "pin" }, counts, 0).goals.map((g) => g.kind)).not.toContain("theme");
  });

  it("is checked when it comes from a file", () => {
    const w = planWeek(input());
    expect(isWeek(JSON.parse(JSON.stringify(w)))).toBe(true);
    expect(isWeek(planWeek(input({ level: "beginner", focus: { topic: "missed-win" } })))).toBe(true);
    for (const bad of [null, {}, { ...w, focus: { theme: "x" } }, { ...w, focus: { topic: "x" } }, { ...w, goals: [{ kind: "x", key: "x", target: 1, from: 0 }] }, { ...w, goals: [{ ...w.goals[0], key: "theme:x" }] }, { ...w, level: "pro" }]) expect(isWeek(bad)).toBe(false);
  });

  it("knows what's behind", () => {
    const w = planWeek(input());
    const half = { ...input().counts, "theme:bad-trade": 16, reviews: 28 };
    expect(behind(viewWeek(w, half), at(2026, 12, 30))).toEqual(["due", "opening"]);
    expect(behind(viewWeek(w, half), at(2027, 1, 3))).toEqual(["theme", "due", "opening"]);
  });
});

describe("Today's 3 with a plan for the week", () => {
  const today: TodayInput = {
    level: "improving",
    due: 0,
    unreviewed: [{ id: "g1", opponent: "Kim" }],
    toReplay: [{ id: "g0", opponent: "Lee" }],
    pattern: { theme: "fork", topic: "Forks", left: 9 },
    nextOpening: { id: "italian", step: "build", title: "Italian Game", started: false },
    counts: {},
    exits: [],
  };
  const ids = (i: TodayInput) => planToday(i).map((t) => t.id.split(":")[0]);
  it("puts what's behind first", () => {
    expect(ids(today)).toEqual(["review", "theme", "lesson"]);
    expect(ids({ ...today, behind: ["opening"] })).toEqual(["opening", "review", "theme"]);
  });
  it("keeps due mistakes in their place", () => {
    expect(ids({ ...today, due: 3, behind: ["opening"] })).toEqual(["due", "opening", "review"]);
  });
});
