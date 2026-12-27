import type { Level } from "./levels";
import { SESSION } from "./lines";

// Today's 3: three small tasks for the day, picked from what the phone already knows (games not yet
// reviewed, mistakes due, your weak theme, where you are on the path). Picked once a day and kept, so
// finishing one doesn't reshuffle the rest; each is ticked when what it asks for has happened.

export type Tone = "green" | "gold" | "orange" | "teal" | "violet" | "tan" | "blue";

export type TaskCheck =
  /** This game has been reviewed, or another of yours today: reviewing one is what it asks for. */
  | { kind: "review"; gameId: string }
  /** The deck's due count dropped by `count` from `from`. */
  | { kind: "due"; from: number; count: number }
  /** A counter (puzzles solved in a theme or set) went up by `need` from `from`. */
  | { kind: "count"; key: string; from: number; need: number }
  /** Something got done: a path step, an endgame won, an opening move changed, an opening exit or lesson step, a game's moments replayed. */
  | { kind: "flag"; key: string };

export type TodayTask = {
  id: string;
  title: string;
  /** About how long it takes, in minutes. */
  minutes: number;
  href: string;
  tone: Tone;
  check: TaskCheck;
};

export type TodayInput = {
  level: Level;
  /** Positions due in the review deck. */
  due: number;
  /** Your games not reviewed yet, newest first. */
  unreviewed: { id: string; opponent: string }[];
  /** Reviewed games whose moments you haven't replayed yet, newest first. */
  toReplay: { id: string; opponent: string }[];
  /** Your pattern's theme, and the theme to practise next otherwise, with how many puzzles are left. */
  pattern?: { theme: string; topic: string; left: number };
  nextTheme?: { theme: string; topic: string; left: number };
  /** Solved counts by key: "theme:fork", "easy:win-a-piece". */
  counts: Record<string, number>;
  /** The next step on the Start here path (beginners). */
  nextStep?: { key: string; title: string; href: string };
  /** The easy puzzle set you're on (beginners). */
  nextEasy?: { set: string; title: string; left: number };
  /** The next endgame to win for your level (a basic mate for beginners). */
  nextEndgame?: { id: string; title: string };
  /** Places your games left the opening book, most frequent first. */
  exits: { key: string; label: string }[];
  /** The opening move that costs you most, to change. */
  fix?: { key: string; title: string };
  /** Positions of your openings to practise now. Undefined while they aren't known. */
  lines?: number;
  /** The next step of the opening lesson you're on, or of one to start. */
  nextOpening?: { id: string; step: string; title: string; started: boolean };
  /** Blunder check is due: not done for a few days. */
  check?: boolean;
  /** Kinds of task that are behind in the week's plan ("theme", "review"): these come first. */
  behind?: string[];
};

/** The flag for "you reviewed a game today". */
export const REVIEWED = "reviewed";
/** The flag for a finished round of Blunder check. */
export const CHECKED = "check";

const PUZZLES = 5;
const DUE_MAX = 5;
/** Fewer positions than this aren't worth a task of their own. */
const LINES_MIN = 3;
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

type Make = () => TodayTask | undefined;

/** Up to three tasks for today, in the order your level puts first. */
export function planToday(i: TodayInput): TodayTask[] {
  const due: Make = () => {
    if (!i.due) return undefined;
    const count = Math.min(i.due, DUE_MAX);
    return { id: "due", title: `Replay ${plural(count, "mistake")} that ${count === 1 ? "is" : "are"} due`, minutes: count, href: "/review", tone: "gold", check: { kind: "due", from: i.due, count } };
  };
  const review: Make = () => {
    const g = i.unreviewed[0];
    return g && { id: `review:${g.id}`, title: `Review your game vs ${g.opponent}`, minutes: 3, href: `/game/${g.id}`, tone: "green", check: { kind: "review", gameId: g.id } };
  };
  const replay: Make = () => {
    const g = i.toReplay[0];
    return g && { id: `lesson:${g.id}`, title: `Replay the moments from your game vs ${g.opponent}`, minutes: 4, href: `/game/${g.id}`, tone: "blue", check: { kind: "flag", key: `lesson:${g.id}` } };
  };
  const theme = (t: TodayInput["pattern"], why: string): Make => () => {
    if (!t || t.left <= 0) return undefined;
    const key = `theme:${t.theme}`;
    const need = Math.min(PUZZLES, t.left);
    return { id: key, title: `${why}${plural(need, "puzzle")} on ${t.topic.toLowerCase()}`, minutes: need, href: `/practice/${t.theme}`, tone: "orange", check: { kind: "count", key, from: i.counts[key] ?? 0, need } };
  };
  const step: Make = () => {
    const s = i.nextStep;
    return s && { id: `step:${s.key}`, title: `Start here: ${s.title}`, minutes: 4, href: s.href, tone: "teal", check: { kind: "flag", key: s.key } };
  };
  const easy: Make = () => {
    const e = i.nextEasy;
    if (!e || e.left <= 0) return undefined;
    const key = `easy:${e.set}`;
    const need = Math.min(PUZZLES, e.left);
    return { id: key, title: `${need} easy puzzles: ${e.title}`, minutes: 3, href: `/easy/${e.set}`, tone: "green", check: { kind: "count", key, from: i.counts[key] ?? 0, need } };
  };
  const endgame: Make = () => {
    const e = i.nextEndgame;
    return e && { id: `endgame:${e.id}`, title: i.level === "beginner" ? `Checkmate: ${e.title}` : `Endgame: ${e.title}`, minutes: 4, href: `/endgames/${e.id}`, tone: "violet", check: { kind: "flag", key: `endgame:${e.id}` } };
  };
  const exit: Make = () => {
    const x = i.exits[0];
    return x && { id: `exit:${x.key}`, title: `Find the book move: ${x.label}`, minutes: 2, href: `/drill/exit/${encodeURIComponent(x.key)}`, tone: "tan", check: { kind: "flag", key: `exit:${x.key}` } };
  };

  const fix: Make = () => {
    const f = i.fix;
    return f && { id: `linefix:${f.key}`, title: f.title, minutes: 2, href: `/lines/fix/${f.key}`, tone: "tan", check: { kind: "flag", key: `linefix:${f.key}` } };
  };
  const lines: Make = () => {
    if (!i.lines || i.lines < LINES_MIN) return undefined;
    const n = Math.min(i.lines, SESSION);
    return { id: "lines", title: `Practise ${n} positions from your openings`, minutes: Math.ceil(n / 2), href: "/lines/practice", tone: "tan", check: { kind: "flag", key: "lines" } };
  };
  // One opening task a day: the move to change, else practice, else where you left the book.
  const mine: Make = () => fix() ?? lines() ?? (i.level === "club" ? exit() : undefined);

  // A lesson you've started comes sooner than the offer of a new one.
  const opening = (started: boolean): Make => () => {
    const o = i.nextOpening;
    if (!o || o.started !== started) return undefined;
    const key = `opening:${o.id}:${o.step}`;
    return { id: key, title: o.title, minutes: 4, href: `/openings/learn/${o.id}?step=${encodeURIComponent(o.step)}`, tone: "tan", check: { kind: "flag", key } };
  };

  const check: Make = () => (i.check ? { id: CHECKED, title: "Blunder check: which move is safe?", minutes: 4, href: "/blunder-check", tone: "blue", check: { kind: "flag", key: CHECKED } } : undefined);

  const weak = theme(i.pattern, "Your weak spot: ");
  const next = theme(i.nextTheme, "");
  const order: Record<Level, Make[]> = {
    beginner: [step, easy, check, fix, opening(true), endgame, due, review, opening(false), next],
    improving: [due, mine, review, check, opening(true), weak, replay, opening(false), endgame, next],
    club: [mine, due, check, opening(true), review, weak, opening(false), endgame, next],
  };
  const out: TodayTask[] = [];
  for (const make of order[i.level]) {
    const t = make();
    // A path step can be the same easy set or mate as another task: one task per screen.
    if (t && !out.some((o) => o.id === t.id || o.href === t.href)) out.push(t);
  }
  // Mistakes that are due keep their place: they come back on the day they do for a reason.
  const first = (t: TodayTask) => t.id === "due" || !!i.behind?.includes(t.id.split(":")[0]);
  return [...(i.behind?.length ? out.filter(first) : []), ...out.filter((t) => !i.behind?.length || !first(t))].slice(0, 3);
}

export type TodayState = {
  due: number;
  reviewed: ReadonlySet<string>;
  counts: Record<string, number>;
  flags: ReadonlySet<string>;
};

/** Whether a task is under way: done, or part done (some puzzles solved, some mistakes replayed). */
export function hasProgress(t: TodayTask, s: TodayState): boolean {
  const c = t.check;
  if (c.kind === "due") return s.due < c.from;
  if (c.kind === "count") return (s.counts[c.key] ?? 0) > c.from;
  return isDone(t, s);
}

/** Whether a task's ask has happened. */
export function isDone(t: TodayTask, s: TodayState): boolean {
  const c = t.check;
  switch (c.kind) {
    case "review":
      return s.reviewed.has(c.gameId) || s.flags.has(REVIEWED);
    case "due":
      return s.due <= c.from - c.count;
    case "count":
      return (s.counts[c.key] ?? 0) >= c.from + c.need;
    case "flag":
      return s.flags.has(c.key);
  }
}
