// The week's plan: one thing to work on and a few goals sized from what you did last week. A new one
// starts every Monday by itself; an unfinished one just ends. Progress is how far each counter has moved
// since the week began, so nothing extra has to be recorded while you train.
import type { Level } from "./levels";
import { THEMES } from "./lesson";
import { habitFor, type Topic } from "./plain";
import type { Theme } from "./positional";
import type { Tone } from "./today";

export type GoalKind = "theme" | "easy" | "steps" | "reviews" | "mistakes" | "opening" | "endgame" | "mate" | "days";
/** Running totals, by goal: puzzles solved ("theme:fork"), games reviewed, days trained and so on. */
export type Counts = Record<string, number>;

/** `why`: the last month's report or your latest games say so; without one it's where most players start. */
export type Focus = { why?: "month" | "games" } & ({ theme: Theme; topic?: undefined } | { topic: Exclude<Topic, "quiet">; theme?: undefined });
export type Goal = { kind: GoalKind; /** Its counter. */ key: string; target: number; /** The counter when the week began. */ from: number };
export type Week = { /** Its Monday, "2026-12-28". */ start: string; level: Level; focus: Focus; goals: Goal[] };

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** The Monday of this week, local time. */
export function weekStart(now: number) {
  const d = new Date(now);
  d.setHours(12, 0, 0, 0); // noon: clocks changing can't move the day
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return iso(d);
}
/** Days left, today included: 7 on Monday, 1 on Sunday. */
export const daysLeft = (now: number) => 7 - ((new Date(now).getDay() + 6) % 7);

export const focusText = (f: Focus) => (f.topic ? { title: habitFor(f.topic).heading, text: habitFor(f.topic).habit } : { title: THEMES[f.theme].topic, text: THEMES[f.theme].principle });

/** Smallest, first and largest size of each goal. */
const SIZE: Record<GoalKind, [min: number, first: number, max: number]> = {
  theme: [5, 15, 30],
  easy: [5, 10, 30],
  steps: [1, 3, 8],
  reviews: [1, 3, 10],
  mistakes: [3, 5, 15],
  opening: [1, 1, 3],
  endgame: [1, 1, 3],
  mate: [1, 1, 1],
  days: [2, 3, 6],
};

const doneOf = (g: Goal, counts: Counts) => Math.max(0, (counts[g.key] ?? 0) - g.from);

/** A little more than you did last week, never above last week's goal when you missed it; much less after a quiet one. */
export function nextSize(kind: GoalKind, last?: { target: number; done: number }) {
  const [min, first, max] = SIZE[kind];
  if (!last) return first;
  const more = Math.max(last.done + 1, Math.ceil(last.done * 1.1));
  const size = !last.done ? Math.round(last.target * 0.6) : last.done < last.target ? Math.min(last.target, more) : more;
  return Math.min(max, Math.max(min, size));
}

export type WeekInput = {
  start: string;
  level: Level;
  focus: Focus;
  counts: Counts;
  /** How much of each goal there is to do: puzzles left, mistakes due by Sunday. Missing: none. */
  left: Partial<Record<GoalKind, number>>;
  last?: Week;
  /** Days left in the week, today included. A plan made late in the week asks for less. */
  days?: number;
};

const ORDER: Record<Level, GoalKind[]> = {
  beginner: ["steps", "easy", "mate", "reviews", "mistakes", "opening", "days"],
  improving: ["theme", "reviews", "mistakes", "opening", "endgame", "days"],
  club: ["theme", "reviews", "mistakes", "endgame", "opening", "days"],
};
export const GOALS = 4;

/** Days are counted within one week, so they start from none. */
export const daysKey = (start: string) => `days:${start}`;
const keyOf = (kind: GoalKind, focus: Focus, start: string) => (kind === "theme" ? `theme:${focus.theme}` : kind === "days" ? daysKey(start) : kind);

export function planWeek({ start, level, focus, counts, left, last, days = 7 }: WeekInput): Week {
  const goals: Goal[] = [];
  for (const kind of ORDER[level]) {
    if (goals.length === GOALS) break;
    const room = left[kind] ?? 0;
    if (room <= 0) continue;
    const was = last?.goals.find((g) => g.kind === kind);
    const key = keyOf(kind, focus, start);
    const size = nextSize(kind, was && { target: was.target, done: doneOf(was, counts) });
    goals.push({ kind, key, target: Math.min(room, Math.max(SIZE[kind][0], Math.ceil((size * days) / 7))), from: kind === "days" ? 0 : (counts[key] ?? 0) });
  }
  return { start, level, focus, goals };
}

/** The month's report found something else to work on: the same week, with that as its focus. */
export function refocus(week: Week, focus: Focus, counts: Counts, left: number): Week {
  if (week.focus.theme === focus.theme && week.focus.topic === focus.topic) return week;
  if (!focus.theme) return { ...week, focus };
  const key = keyOf("theme", focus, week.start);
  const goals = week.goals.flatMap((g) => (g.kind !== "theme" ? [g] : left > 0 ? [{ ...g, key, target: Math.min(left, g.target), from: counts[key] ?? 0 }] : []));
  return { ...week, focus, goals };
}

const plural = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;

export function goalTitle(g: Pick<Goal, "kind" | "key" | "target">): string {
  const n = g.target;
  switch (g.kind) {
    case "theme":
      return `${plural(n, "puzzle")} on ${THEMES[g.key.slice(6) as Theme].topic.toLowerCase()}`;
    case "easy":
      return plural(n, "easy puzzle");
    case "steps":
      return `${plural(n, "step")} on your path`;
    case "reviews":
      return `Review ${plural(n, "game")}`;
    case "mistakes":
      return `Replay ${plural(n, "old mistake")}`;
    case "opening":
      return n === 1 ? "One part of an opening lesson" : `${n} parts of an opening lesson`;
    case "endgame":
      return n === 1 ? "Win an endgame" : `Win ${n} endgames`;
    case "mate":
      return "Learn a checkmate";
    case "days":
      return `Train on ${n} days`;
  }
}

export const GOAL_TONE: Record<GoalKind, Tone> = { theme: "orange", easy: "green", steps: "teal", reviews: "green", mistakes: "gold", opening: "tan", endgame: "violet", mate: "violet", days: "gold" };

export type GoalView = Goal & { title: string; count: number; done: boolean };
export type WeekView = { goals: GoalView[]; done: number };

export function viewWeek(week: Week, counts: Counts): WeekView {
  const goals = week.goals.map((g) => {
    const count = Math.min(g.target, doneOf(g, counts));
    return { ...g, title: goalTitle(g), count, done: count >= g.target };
  });
  return { goals, done: goals.filter((g) => g.done).length };
}

/** Which of Today's tasks move a goal along, by the start of their id. */
const TASKS: Record<GoalKind, string[]> = {
  theme: ["theme"],
  easy: ["easy"],
  steps: ["step"],
  reviews: ["review"],
  mistakes: ["due"],
  opening: ["opening"],
  endgame: ["endgame"],
  mate: ["endgame"],
  days: [],
};

/** The kinds of task that are behind where they should be by the end of today. */
export function behind(view: WeekView, now: number): string[] {
  const gone = (8 - daysLeft(now)) / 7;
  return view.goals.filter((g) => !g.done && g.count / g.target < gone).flatMap((g) => TASKS[g.kind]);
}

const KINDS = Object.keys(SIZE) as GoalKind[];
/** Whether something read from a file is a week this version can show. */
export function isWeek(x: unknown): x is Week {
  const w = x as Week;
  const count = (n: unknown) => typeof n === "number" && Number.isFinite(n) && n >= 0;
  const themed = (t: unknown) => typeof t === "string" && Object.hasOwn(THEMES, t);
  try {
    return (
      /^\d{4}-\d\d-\d\d$/.test(w.start) &&
      Object.hasOwn(ORDER, w.level) &&
      (w.focus.theme ? themed(w.focus.theme) : typeof habitFor(w.focus.topic!).habit === "string") &&
      w.goals.every((g) => KINDS.includes(g.kind) && typeof g.key === "string" && count(g.from) && count(g.target) && g.target > 0 && (g.kind !== "theme" || themed(g.key.slice(6))))
    );
  } catch {
    return false;
  }
}
