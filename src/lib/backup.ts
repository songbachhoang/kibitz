// Your progress as one file, and how a file joins what's already on the phone. No server and no
// accounts, so this is how it gets to another phone. Storage and the share sheet are in
// `mobile/lib/backup.ts`; everything here is plain data.
import type { CheckLog } from "./blunder-check";
import { Chess } from "chess.js";
import { getBot } from "./bots";
import type { EasySet } from "./easy-sets";
import type { Site } from "./importers";
import { THEMES } from "./lesson";
import type { Level } from "./levels";
import { isLinePick, type LinePicks, type LineRuns } from "./lines";
import type { LessonProgress } from "./opening-lesson";
import { findExit, type BookSummary } from "./opening-trainer";
import { isReplayed, type GameSummary } from "./pattern";
import { boardOf, type PlayGame } from "./play";
import type { Theme } from "./positional";
import { INTERVALS, type Card } from "./srs";
import type { GameMeta, Review, Side } from "./types";
import { isWeek, type Week } from "./week";

/** Trap school: per trap, whether you found the punish yourself (first try or after a miss). */
export type TrapStats = Record<string, { found: boolean; firstTry: boolean; at: number }>;
type Solved = { solved: string[]; firstTry: number };
export type PracticeStats = Partial<Record<Theme, Solved>>;
/** Per endgame: finished tries, the first time the goal was reached, and the fewest moves it took. */
export type EndgameStats = Record<string, { tries: number; doneAt?: number; bestMoves?: number }>;
/**
 * Opening drills, by line id and side ("italian:giuoco-pianissimo-canal-variation:w"). `plies`: how
 * long the line was at its last clean run (lines can grow when the book is rebuilt; see isLearned).
 */
export type DrillStats = Record<string, { runs: number; clean: number; plies?: number }>;
/**
 * The Start here path: lessons finished (with the fewest moves, for "take all the pawns" tasks) and
 * the beginners' puzzle sets, kept apart from the practice themes.
 */
export type BasicsStats = {
  lessons: Record<string, { at: number; moves?: number }>;
  puzzles: Partial<Record<EasySet, Solved>>;
};

/** What the training screens keep. */
export type Progress = {
  deck: Card[];
  lessonGames: GameSummary[];
  practice: PracticeStats;
  endgames: EndgameStats;
  drills: DrillStats;
  traps: TrapStats;
  basics: BasicsStats;
  openings: LessonProgress;
  /** Your openings: the moves you settled on, and how practising them went. */
  lines: LinePicks;
  lineRuns: LineRuns;
  /** Blunder check: how each position went, and when. */
  checks: CheckLog;
};

/** Who you are to the app. Reminders aren't here: each phone asks for its own permission. */
export type Identity = {
  chesscom?: string;
  lichess?: string;
  ratedLevel?: Level;
  /** null: picked once, then back to following the rating. */
  levelPick?: Level | null;
  level?: Level | "auto";
  noAccount?: boolean;
};

/** Something you opened that can be picked up again; Home reads its progress from the stores. */
export type RecentKind = "theme" | "easy" | "endgame" | "trap" | "drill" | "opening";
export type Recent = { kind: RecentKind; id: string; at: number };

export type PlayPrefs = { bot?: string; side?: Side | "random" };

/** Everything but the games you've played, which can run to many megabytes. */
export type Saved = {
  identity: Identity;
  progress: Progress;
  /** Days you trained, for the streak ("2026-12-20"). */
  days: string[];
  recent: Recent[];
  playing: PlayGame[];
  prefs: PlayPrefs;
  /** The week's plan, with the counts it started from. */
  week?: Week;
};
export type SavedGame = { meta: GameMeta; review?: Review };
export type Backup = Saved & { at: number; games: SavedGame[] };

const APP = "matewise";
const VERSION = 1;
const SITES: Site[] = ["chesscom", "lichess"];

// ---- Writing ---------------------------------------------------------------------------------------

/** The file's text. Games come as the JSON they're stored as, so a thousand reviews needn't be read first. */
export function writeBackup(saved: Saved, games: { meta: string; review: string | null }[], at: number): string {
  const head = JSON.stringify({ app: APP, version: VERSION, at, ...saved });
  const rows = games.map((g) => `{"meta":${g.meta}${g.review ? `,"review":${g.review}` : ""}}`);
  return `${head.slice(0, -1)},"games":[${rows.join(",")}]}`;
}

// ---- Reading ---------------------------------------------------------------------------------------

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => typeof x === "object" && x !== null && !Array.isArray(x);
const num = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const str = (x: unknown): x is string => typeof x === "string" && x !== "";
const strs = (x: unknown): x is string[] => Array.isArray(x) && x.every(str);
const optional = (ok: (x: unknown) => boolean) => (x: unknown) => x === undefined || ok(x);
const list = <T>(x: unknown, ok: (v: Obj) => boolean) => (Array.isArray(x) ? x.filter((v) => isObj(v) && ok(v)) : []) as T[];
/** The entries of a keyed store that have the right shape. */
const table = <T>(x: unknown, ok: (v: Obj) => boolean) => Object.fromEntries(isObj(x) ? Object.entries(x).filter(([, v]) => isObj(v) && ok(v)) : []) as T;
const oneOf = <T extends string>(x: unknown, ...all: T[]) => (all.includes(x as T) ? (x as T) : undefined);

const solved = (v: Obj) => strs(v.solved) && num(v.firstTry);
const text = (x: unknown) => typeof x === "string";
const maybeText = optional(text);
const maybeNum = optional(num);
const side = (x: unknown) => x === "w" || x === "b";
/** Themes can be added in a later version, and the screens look theirs up by name. */
const theme = (x: unknown) => text(x) && Object.hasOwn(THEMES, x as string);
const works = (f: () => unknown) => {
  try {
    f();
    return true;
  } catch {
    return false;
  }
};

const isMeta = (m: unknown) =>
  isObj(m) &&
  str(m.id) &&
  !!oneOf(m.source, "chesscom", "lichess", "pgn", "matewise") &&
  str(m.pgn) &&
  [m.white, m.black].every(text) &&
  str(m.result) &&
  num(m.endTime) &&
  [m.url, m.timeClass, m.opening, m.from, m.help, m.variant].every(maybeText) &&
  [m.whiteElo, m.blackElo].every(maybeNum) &&
  optional(side)(m.you);

const CLASSES = ["book", "brilliant", "great", "best", "excellent", "good", "inaccuracy", "mistake", "blunder"];
const isEval = (e: unknown) => isObj(e) && str(e.fen) && num(e.depth) && Array.isArray(e.pv) && e.pv.every(text) && maybeNum(e.cp) && maybeNum(e.mate) && maybeText(e.best) && optional((s) => isObj(s) && text(s.move))(e.second);
const isMove = (m: unknown) =>
  isObj(m) &&
  str(m.san) &&
  str(m.uci) &&
  side(m.color) &&
  CLASSES.includes(m.cls as string) &&
  [m.ply, m.winBefore, m.winAfter, m.loss, m.accuracy].every(num) &&
  [m.bestSan, m.explanation, m.problem].every(maybeText) &&
  optional(theme)(m.theme) &&
  !!oneOf(m.phase, "opening", "middlegame", "endgame");
const isReview = (r: unknown) =>
  isObj(r) &&
  num(r.depth) &&
  Array.isArray(r.evals) &&
  Array.isArray(r.moves) &&
  r.evals.length === r.moves.length + 1 &&
  r.evals.every(isEval) &&
  r.moves.every(isMove) &&
  isObj(r.accuracy) &&
  [r.accuracy.w, r.accuracy.b].every((a) => a === null || num(a)) &&
  maybeNum(r.bookPlies) &&
  optional((o) => isObj(o) && text(o.eco) && text(o.name))(r.opening) &&
  optional((t) => isObj(t) && Object.values(t).every(isEval))(r.threats);

const plays = (fen: string, line: string[]) =>
  works(() => {
    const c = new Chess(fen);
    for (const m of line) c.move(m);
  });
const isCard = (c: Obj) =>
  str(c.id) &&
  isObj(c.puzzle) &&
  str(c.puzzle.fen) &&
  strs(c.puzzle.line) &&
  c.puzzle.line.length > 0 &&
  plays(c.puzzle.fen, c.puzzle.line) &&
  optional(strs)(c.puzzle.alsoFirst) &&
  maybeText(c.puzzle.lastMove) &&
  str(c.label) &&
  str(c.game) &&
  maybeText(c.note) &&
  num(c.box) &&
  !!INTERVALS[c.box] &&
  [c.due, c.added, c.reps, c.lapses].every(num);

/** A card without a theme this version doesn't know: it can still be reviewed. */
const readCard = (c: Card): Card => {
  const known = (t?: Theme) => (theme(t) ? t : undefined);
  return { ...c, theme: known(c.theme), puzzle: { ...c.puzzle, theme: known(c.puzzle.theme) } };
};

const isLesson = (g: Obj) => str(g.gameId) && num(g.endTime) && side(g.side) && text(g.title) && Array.isArray(g.slips) && optional(isObj)(g.tried);
/** The same for a lesson game: without the slips and book moves that can't be used. */
function readLesson({ book, slips, ...g }: GameSummary): GameSummary {
  const good = (b: BookSummary) => num(b.plies) && strs(b.moves) && works(() => findExit(b, g.side));
  return { ...g, slips: slips.filter((s) => isObj(s) && theme(s.theme) && num(s.loss)), ...(isObj(book) && good(book) && { book }) };
}

const isPlaying = (g: Obj) =>
  str(g.id) &&
  !!getBot(String(g.bot)) &&
  side(g.side) &&
  str(g.start) &&
  strs(g.moves) &&
  [g.given, g.undos, g.hints, g.startedAt, g.playedAt].every(num) &&
  optional((f) => isObj(f) && text(f.title) && maybeText(f.plan))(g.from) &&
  works(() => boardOf(g as PlayGame));

/**
 * Reads a backup file. Throws with a readable message when it isn't one. Entries that don't look right
 * are left out: a damaged one would come back every time the app opens.
 */
export function readBackup(text: string): Backup {
  let x: unknown;
  try {
    x = JSON.parse(text);
  } catch {
    x = undefined;
  }
  if (!isObj(x) || x.app !== APP || !num(x.version)) throw new Error("This isn't a Matewise backup. Look for a file called “matewise-backup” and a date.");
  if (x.version > VERSION) throw new Error("This backup comes from a newer version of Matewise. Update the app, then try again.");
  const id = isObj(x.identity) ? x.identity : {};
  const p = isObj(x.progress) ? x.progress : {};
  const basics = isObj(p.basics) ? p.basics : {};
  const prefs = isObj(x.prefs) ? x.prefs : {};
  const level = (v: unknown) => oneOf<Level>(v, "beginner", "improving", "club");
  return {
    at: num(x.at) ? x.at : 0,
    identity: {
      chesscom: str(id.chesscom) ? id.chesscom : undefined,
      lichess: str(id.lichess) ? id.lichess : undefined,
      ratedLevel: level(id.ratedLevel),
      levelPick: level(id.levelPick),
      level: id.level === "auto" ? "auto" : level(id.level),
      noAccount: id.noAccount === true || undefined,
    },
    progress: {
      deck: list<Card>(p.deck, isCard).map(readCard),
      lessonGames: list<GameSummary>(p.lessonGames, isLesson).map(readLesson),
      practice: table<PracticeStats>(p.practice, solved),
      endgames: table<EndgameStats>(p.endgames, (e) => num(e.tries) && optional(num)(e.doneAt) && optional(num)(e.bestMoves)),
      drills: table<DrillStats>(p.drills, (d) => num(d.runs) && num(d.clean) && optional(num)(d.plies)),
      traps: table<TrapStats>(p.traps, (t) => num(t.at)),
      basics: { lessons: table(basics.lessons, (l) => num(l.at) && optional(num)(l.moves)), puzzles: table(basics.puzzles, solved) },
      openings: table<LessonProgress>(p.openings, (o) => Object.values(o).every(num)),
      lines: table<LinePicks>(p.lines, (l) => str(l.san) && strs(l.path) && num(l.at) && optional((k) => typeof k === "boolean")(l.kept) && maybeText(l.was) && isLinePick(l as LinePicks[string])),
      lineRuns: table<LineRuns>(p.lineRuns, (r) => num(r.box) && !!INTERVALS[r.box] && num(r.due)),
      checks: table<CheckLog>(p.checks, (c) => typeof c.right === "boolean" && num(c.at)),
    },
    days: Array.isArray(x.days) ? x.days.filter((d): d is string => str(d) && /^\d{4}-\d\d-\d\d$/.test(d)) : [],
    recent: list<Recent>(x.recent, (r) => !!oneOf<RecentKind>(r.kind, "theme", "easy", "endgame", "trap", "drill", "opening") && str(r.id) && num(r.at)),
    playing: list<PlayGame>(x.playing, isPlaying),
    prefs: { bot: getBot(String(prefs.bot))?.id, side: oneOf(prefs.side, "w", "b", "random") },
    ...(isWeek(x.week) && { week: x.week }),
    games: list<SavedGame>(x.games, (g) => isMeta(g.meta)).map((g) => (isReview(g.review) ? g : { meta: g.meta })),
  };
}

// ---- Joining ---------------------------------------------------------------------------------------

// What's on the phone stays, the file adds to it, and where both know something the further one counts.
// Restoring the same file twice changes nothing.

const most = (a?: number, b?: number) => (a === undefined ? b : b === undefined ? a : Math.max(a, b));
const least = (a?: number, b?: number) => (a === undefined ? b : b === undefined ? a : Math.min(a, b));

function joinTables<V>(a: Record<string, V>, b: Record<string, V>, join: (a: V, b: V) => V): Record<string, V> {
  const out = { ...b, ...a };
  for (const k of Object.keys(a)) if (Object.hasOwn(b, k)) out[k] = join(a[k], b[k]);
  return out;
}

function joinLists<V>(a: V[], b: V[], key: (v: V) => string, join: (a: V, b: V) => V): V[] {
  const theirs = new Map(b.map((v) => [key(v), v]));
  const mine = new Set(a.map(key));
  return [...a.map((v) => (theirs.has(key(v)) ? join(v, theirs.get(key(v))!) : v)), ...b.filter((v) => !mine.has(key(v)))];
}

/** Which ones were first tries isn't kept, so of two different lists the higher count stands. */
const joinSolved = (a: Solved, b: Solved): Solved => ({ solved: [...new Set([...a.solved, ...b.solved])], firstTry: Math.max(a.firstTry, b.firstTry) });

function joinLesson(a: GameSummary, b: GameSummary): GameSummary {
  if (isReplayed(a)) return a;
  return isReplayed(b) ? b : { ...a, tried: { ...b.tried, ...a.tried } };
}

export function joinProgress(a: Progress, b: Progress): Progress {
  const trap = (t: TrapStats[string]) => (t.firstTry ? 2 : t.found ? 1 : 0);
  return {
    // The card reviewed more often has the later schedule.
    deck: joinLists(a.deck, b.deck, (c) => c.id, (x, y) => (y.reps > x.reps ? y : x)),
    lessonGames: joinLists(a.lessonGames, b.lessonGames, (g) => g.gameId, joinLesson),
    practice: joinTables(a.practice as Record<string, Solved>, b.practice as Record<string, Solved>, joinSolved),
    endgames: joinTables(a.endgames, b.endgames, (x, y) => ({ tries: Math.max(x.tries, y.tries), doneAt: least(x.doneAt, y.doneAt), bestMoves: least(x.bestMoves, y.bestMoves) })),
    drills: joinTables(a.drills, b.drills, (x, y) => ({ runs: Math.max(x.runs, y.runs), clean: Math.max(x.clean, y.clean), plies: most(x.plies, y.plies) })),
    traps: joinTables(a.traps, b.traps, (x, y) => (trap(y) > trap(x) ? y : x)),
    basics: {
      lessons: joinTables(a.basics.lessons, b.basics.lessons, (x, y) => ({ at: Math.min(x.at, y.at), moves: least(x.moves, y.moves) })),
      puzzles: joinTables(a.basics.puzzles as Record<string, Solved>, b.basics.puzzles as Record<string, Solved>, joinSolved),
    },
    openings: joinTables(a.openings, b.openings, (x, y) => joinTables(x, y, Math.max)),
    // The later choice stands. Practice further along has the later date.
    lines: joinTables(a.lines, b.lines, (x, y) => (y.at > x.at ? y : x)),
    lineRuns: joinTables(a.lineRuns, b.lineRuns, (x, y) => (y.due > x.due ? y : x)),
    checks: joinTables(a.checks, b.checks, (x, y) => (y.at > x.at ? y : x)),
  };
}

/** Days trained on either phone, in order. None after `today`: the streak reads the last one. */
export const joinDays = (a: string[], b: string[], today: string) => [...new Set([...a, ...b])].filter((d) => d <= today).sort();

export const joinRecent = (a: Recent[], b: Recent[]) => joinLists(a, b, (r) => `${r.kind}:${r.id}`, (x, y) => (y.at > x.at ? y : x)).sort((x, y) => y.at - x.at);

/**
 * The plan to go on with. The file's when it's for this week or a later one: its goals were counted from
 * the file's numbers, and on a phone set up a moment ago the joined ones would tick every goal at once.
 * An older one, or none, means a new plan.
 */
export const joinWeek = (a: Week | undefined, b: Week | undefined) => (b && (!a || b.start >= a.start) ? b : undefined);

/** Unfinished games, `keep` at most: the phone's all stay. One that has ended on the phone isn't unfinished. */
export function joinPlaying(a: PlayGame[], b: PlayGame[], ended: Set<string>, keep: number): PlayGame[] {
  const newest = (x: PlayGame, y: PlayGame) => y.playedAt - x.playedAt;
  const theirs = b.filter((g) => !ended.has(g.id)).sort(newest);
  return joinLists(a, theirs, (g) => g.id, (x, y) => (y.playedAt > x.playedAt ? y : x)).slice(0, Math.max(keep, a.length)).sort(newest);
}

/** Sites where the file has someone else's username than the phone. */
export const switches = (a: Identity, b: Identity) => SITES.filter((s) => a[s] && b[s] && a[s]!.toLowerCase() !== b[s]!.toLowerCase());

/** The file's usernames, and the phone's where it has none. A level the phone knows stays, unless it came from someone else's games. */
export function joinIdentity(a: Identity, b: Identity): Identity {
  return {
    chesscom: b.chesscom ?? a.chesscom,
    lichess: b.lichess ?? a.lichess,
    ratedLevel: switches(a, b).length ? b.ratedLevel : (a.ratedLevel ?? b.ratedLevel),
    levelPick: a.levelPick === undefined ? b.levelPick : a.levelPick,
    level: a.level ?? b.level,
    noAccount: a.noAccount || b.noAccount,
  };
}

/** "31 games, 12 moments to review and 9 days of training": what the file would bring. */
export function describeBackup(b: Backup): string {
  const n = (count: number, one: string, more: string) => (count ? [`${count.toLocaleString("en")} ${count === 1 ? one : more}`] : []);
  const p = b.progress;
  const puzzles = [...Object.values(p.practice), ...Object.values(p.basics.puzzles)].reduce((sum, t) => sum + (t?.solved.length ?? 0), 0);
  const lessons = Object.keys(p.basics.lessons).length + Object.keys(p.openings).length;
  const parts = [...n(b.games.length, "game", "games"), ...n(p.deck.length, "moment to review", "moments to review"), ...n(puzzles, "puzzle", "puzzles"), ...n(lessons, "lesson", "lessons"), ...n(b.days.length, "day of training", "days of training")];
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : (parts[0] ?? "your settings");
}
