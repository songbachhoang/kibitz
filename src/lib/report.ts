// The month in review: how it went, what cost you most, your best move and which openings work, from
// your own games. It claims only what the numbers carry: a change smaller than luck explains is "about the
// same", and openings are compared by the moves you played, as the sites' names mix different replies.
import { resultFor } from "./importers";
import { bestMoveOf, mistakeMoments, THEMES, type Lesson } from "./lesson";
import { sanWords } from "./levels";
import { namesMove, reviewMoments, type Moment } from "./moments";
import { firstMoves } from "./opening-lesson";
import type { OpeningLesson } from "./opening-lessons/types";
import { plainFor, plainText, type Topic } from "./plain";
import type { Theme } from "./positional";
import type { GameMeta, MoveClass, Review, Side } from "./types";

// ---- Months ----------------------------------------------------------------------------------------

/** "2026-12", in the phone's own time zone. */
export type Month = string;

const key = (y: number, m: number) => `${y}-${String(m + 1).padStart(2, "0")}`;
const parts = (m: Month) => m.split("-").map(Number) as [number, number];
export function monthOf(t: number): Month {
  const d = new Date(t);
  return key(d.getFullYear(), d.getMonth());
}
export const isMonth = (s: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
/** When the month starts, `by` months later (ms, local). */
export const monthStart = (m: Month, by = 0) => new Date(parts(m)[0], parts(m)[1] - 1 + by, 1).getTime();
export const addMonths = (m: Month, by: number) => monthOf(monthStart(m, by));
const NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const monthName = (m: Month) => NAMES[parts(m)[1] - 1];
const within = (t: number, m: Month) => t >= monthStart(m) && t < monthStart(m, 1);

// ---- Games -----------------------------------------------------------------------------------------

/** What the report needs of a game: small, so a month of a thousand fits. */
export type MonthGame = {
  id: string;
  end: number;
  source: GameMeta["source"];
  timeClass?: string;
  side: Side;
  out?: "win" | "loss" | "draw";
  /** Your rating before and after it, where the site says. */
  before?: number;
  after?: number;
  /** The first moves, "e4 c5 Nf3 …". Missing when it didn't start from the usual position. */
  moves?: string;
};

const PLIES = 12;

export function monthGame(g: GameMeta, side: Side): MonthGame {
  const elo = g.variant ? undefined : side === "w" ? g.whiteElo : g.blackElo; // Chess960 has a rating of its own
  // Chess.com gives the rating after the game. Lichess gives the one before it, and the change in the PGN.
  const diff = g.source === "lichess" ? Number(g.pgn.match(side === "w" ? /\[WhiteRatingDiff "([+-]?\d+)"\]/ : /\[BlackRatingDiff "([+-]?\d+)"\]/)?.[1] ?? 0) : 0;
  const moves = g.variant ? undefined : firstMoves(g.pgn, PLIES)?.join(" ");
  return {
    id: g.id,
    end: g.endTime,
    source: g.source,
    timeClass: g.timeClass,
    side,
    out: resultFor(g.result, side),
    ...(elo !== undefined && { after: elo + diff, ...(g.source === "lichess" && { before: elo }) }),
    ...(moves && { moves }),
  };
}

type Score = { win: number; draw: number; loss: number };
const tally = (gs: MonthGame[]): Score => ({
  win: gs.filter((g) => g.out === "win").length,
  draw: gs.filter((g) => g.out === "draw").length,
  loss: gs.filter((g) => g.out === "loss").length,
});
const total = (s: Score) => s.win + s.draw + s.loss;

export type RatingChange = Score & { source: MonthGame["source"]; timeClass: string; games: number; from: number; to: number; line: number[] };

const LINE = 80;

/** Your rating over the month in the kind of game you played most: ratings of different kinds don't compare. */
function ratingChange(games: MonthGame[], earlier: MonthGame[]): RatingChange | undefined {
  const kinds = new Map<string, MonthGame[]>();
  for (const g of games) if (g.after !== undefined && g.timeClass) kinds.set(`${g.source} ${g.timeClass}`, [...(kinds.get(`${g.source} ${g.timeClass}`) ?? []), g]);
  const most = [...kinds.values()].sort((a, b) => b.length - a.length)[0];
  if (!most || most.length < 2) return undefined;
  const first = most[0];
  const was = earlier.filter((g) => g.source === first.source && g.timeClass === first.timeClass && g.after !== undefined).at(-1);
  const from = first.before ?? was?.after ?? first.after!;
  const line = [from, ...most.map((g) => g.after!)];
  const step = Math.ceil(line.length / LINE);
  return {
    source: first.source,
    timeClass: first.timeClass!,
    games: most.length,
    ...tally(most),
    from,
    to: most.at(-1)!.after!,
    line: line.filter((_, i) => i % step === 0 || i === line.length - 1),
  };
}

// ---- Accuracy --------------------------------------------------------------------------------------

export const MIN_GAMES = 5;
const BAD: MoveClass[] = ["inaccuracy", "mistake", "blunder"];
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const spread = (xs: number[]) => xs.reduce((a, x) => a + (x - mean(xs)) ** 2, 0) / (xs.length - 1);

export type Accuracy = { value: number; games: number; change?: "up" | "down" | "same" };

/** This month's average, and whether it really moved: by more than two games' worth of luck. */
export function accuracyChange(now: number[], before: number[]): Accuracy | undefined {
  if (!now.length) return undefined;
  const value = Math.round(mean(now));
  if (now.length < MIN_GAMES || before.length < MIN_GAMES) return { value, games: now.length };
  const diff = mean(now) - mean(before);
  const luck = 2 * Math.sqrt(spread(now) / now.length + spread(before) / before.length);
  return { value, games: now.length, change: Math.abs(diff) <= Math.max(luck, 1) ? "same" : diff > 0 ? "up" : "down" };
}

// ---- Reviewed games ----------------------------------------------------------------------------------

/** What the report needs of a review, worked out once per game: the reviews themselves are big. */
export type Digest = {
  id: string;
  end: number;
  side: Side;
  accuracy?: number;
  /** Your inaccuracies, mistakes and blunders: their theme and the winning chances they cost. */
  slips: { theme: Theme; loss: number }[];
  /** The mistakes that changed the game, as a player just starting would put them. */
  topics: { topic: Slip; loss: number }[];
  /** Your best move: a brilliant one or the only good one. */
  best?: { ply: number; brilliant: boolean; win: number };
};
/** A plain-word topic that names something: "quiet" slips don't. */
export type Slip = Exclude<Topic, "quiet">;

export function digest(id: string, end: number, side: Side, review: Review): Digest {
  const best = bestMoveOf(review, side);
  return {
    id,
    end,
    side,
    ...(review.accuracy[side] !== null && { accuracy: review.accuracy[side]! }),
    slips: review.moves.filter((m) => m.color === side && BAD.includes(m.cls)).map((m) => ({ theme: m.theme ?? "prophylaxis", loss: m.loss })),
    topics: mistakeMoments(review, side, 10).flatMap((t) => {
      const plain = plainFor(review, t.ply);
      return plain && plain.topic !== "quiet" ? [{ topic: plain.topic, loss: (t.winBefore - t.winAfter) * (plain.clear + 1) }] : [];
    }),
    ...(best && { best: { ply: best.ply, brilliant: best.cls === "brilliant", win: best.winAfter } }),
  };
}

// ---- What cost you most ----------------------------------------------------------------------------

/** What a mistake was about: a lesson theme, or a plain-word topic for a player just starting. */
export type About = { theme: Theme; topic?: undefined } | { topic: Slip; theme?: undefined };
export type Top = About & {
  games: number;
  /** The games where it cost the most, dearest first. */
  gameIds: string[];
};
export type Cost =
  /** Too few reviewed games to say. */
  | { ready: false; reviewed: number }
  | { ready: true; of: number; top?: Top; /** It was the month before's too. */ again?: boolean };

function dearest(list: Digest[], beginner: boolean): Top | undefined {
  const by = new Map<string, { about: About; loss: number; games: Map<string, number> }>();
  for (const g of list)
    for (const s of beginner ? g.topics : g.slips) {
      const about: About = "topic" in s ? { topic: s.topic } : { theme: s.theme };
      const key = (about.topic ?? about.theme)!;
      const t = by.get(key) ?? { about, loss: 0, games: new Map() };
      t.loss += s.loss;
      t.games.set(g.id, Math.max(t.games.get(g.id) ?? 0, s.loss));
      by.set(key, t);
    }
  const top = [...by.values()].filter((t) => t.games.size >= 2).sort((a, b) => b.loss - a.loss)[0];
  return top && { ...top.about, games: top.games.size, gameIds: [...top.games].sort((a, b) => b[1] - a[1]).map(([id]) => id) };
}

/** What cost you the most winning chances in the month's reviewed games. */
export function monthCost(digests: Digest[], month: Month, beginner: boolean): Cost {
  const now = digests.filter((g) => within(g.end, month));
  if (now.length < MIN_GAMES) return { ready: false, reviewed: now.length };
  const top = dearest(now, beginner);
  if (!top) return { ready: true, of: now.length };
  const before = digests.filter((g) => within(g.end, addMonths(month, -1)));
  const was = before.length >= MIN_GAMES ? dearest(before, beginner) : undefined;
  return { ready: true, of: now.length, top, again: !!was && was.topic === top.topic && was.theme === top.theme };
}

const TOPICS: Record<Slip, { title: string; what: string }> = {
  "missed-mate": { title: "You had checkmate and missed it", what: "you could have checkmated them" },
  "allowed-mate": { title: "Your king got caught", what: "your move let them force checkmate" },
  "unsafe-square": { title: "Pieces on unsafe squares", what: "you moved a piece where they could take it" },
  "left-hanging": { title: "Pieces left under attack", what: "they were attacking a piece and you left it there" },
  exposed: { title: "Pieces left without a guard", what: "your move let them take something" },
  "bad-capture": { title: "Captures that cost you", what: "you took something and lost more back" },
  "double-attack": { title: "Two of your pieces attacked at once", what: "one move of theirs hit two of your pieces" },
  "missed-win": { title: "Chances you didn't take", what: "you could have won something and missed it" },
  later: { title: "Their next move caught you out", what: "their best answer won something a move later" },
};
const ONE: Theme[] = ["fork", "pin", "skewer", "back-rank", "king-attack", "king-safety", "endgame-king"];

/** "Losing trades cost you the most", and in how many games. */
export function costText(cost: Extract<Cost, { ready: true }>, month: Month) {
  const { top, of } = cost;
  if (!top) return { title: "Nothing kept costing you", detail: `No mistake came back in your ${of} reviewed games.` };
  const again = cost.again ? ` It was ${monthName(addMonths(month, -1))}'s biggest cost too.` : "";
  if (top.topic) return { title: TOPICS[top.topic].title, detail: `In ${top.games} of ${of} games ${TOPICS[top.topic].what}.${again}` };
  const noun = ONE.includes(top.theme) ? THEMES[top.theme].topic : THEMES[top.theme].noun;
  return { title: `${noun} cost you the most`, detail: `In ${top.games} of your ${of} reviewed games.${again}` };
}

// ---- Openings --------------------------------------------------------------------------------------

export type Option = Score & { san: string };
/** Somewhere you played different moves: the moves before it, and how each of yours did. */
export type Choice = { side: Side; after: string[]; options: Option[]; /** The one that does better, when it's more than luck. */ clear?: { play: string; not: string } };

/** Two scores this many standard errors apart aren't luck, even picking the widest gap out of several. */
const CLEAR = 2.4;
/** How far apart two scores are, in standard errors. */
function apart(a: Score, b: Score) {
  const [m, n] = [total(a), total(b)];
  const [p, q] = [a.win + a.draw / 2, b.win + b.draw / 2];
  const pool = (p + q) / (m + n);
  const se = Math.sqrt(pool * (1 - pool) * (1 / m + 1 / n));
  return se ? (p / m - q / n) / se : 0;
}
const rate = (s: Score) => (s.win + s.draw / 2) / total(s);

/** Your first two moves on each side, wherever you tried more than one often enough to compare. */
export function choices(games: MonthGame[]): Choice[] {
  const spots = new Map<string, { side: Side; after: string[]; by: Map<string, MonthGame[]> }>();
  for (const g of games) {
    if (!g.moves || !g.out) continue;
    const moves = g.moves.split(" ");
    for (const at of g.side === "w" ? [0, 2] : [1, 3]) {
      if (at >= moves.length) break;
      const after = moves.slice(0, at);
      const id = `${g.side} ${after.join(" ")}`;
      const spot = spots.get(id) ?? { side: g.side, after, by: new Map<string, MonthGame[]>() };
      spot.by.set(moves[at], [...(spot.by.get(moves[at]) ?? []), g]);
      spots.set(id, spot);
    }
  }
  const out: Choice[] = [];
  for (const { side, after, by } of spots.values()) {
    const options = [...by].map(([san, gs]) => ({ san, ...tally(gs) })).filter((o) => total(o) >= MIN_GAMES);
    if (options.length < 2) continue;
    options.sort((a, b) => total(b) - total(a));
    const ranked = [...options].sort((a, b) => rate(b) - rate(a));
    const [best, worst] = [ranked[0], ranked.at(-1)!];
    const clear = apart(best, worst) >= CLEAR;
    // The two compared are always among the ones shown.
    const shown = clear ? [best, worst, ...options.filter((o) => o !== best && o !== worst)] : options;
    out.push({ side, after, options: shown.slice(0, 3), ...(clear && { clear: { play: best.san, not: worst.san } }) });
  }
  const size = (c: Choice) => c.options.reduce((n, o) => n + total(o), 0);
  return out.sort((a, b) => Number(!!b.clear) - Number(!!a.clear) || size(b) - size(a)).slice(0, 2);
}

/** With nothing to compare: what you open with, and what you answer most. */
export function habits(games: MonthGame[]): Choice[] {
  const out: Choice[] = [];
  for (const side of ["w", "b"] as const) {
    const at = side === "w" ? 0 : 1;
    const by = new Map<string, MonthGame[]>();
    for (const g of games) {
      const m = g.side === side && g.out ? g.moves?.split(" ") : undefined;
      if (m && m.length > at) by.set(m.slice(0, at + 1).join(" "), [...(by.get(m.slice(0, at + 1).join(" ")) ?? []), g]);
    }
    const top = [...by].sort((a, b) => b[1].length - a[1].length)[0];
    if (!top || top[1].length < MIN_GAMES) continue;
    const moves = top[0].split(" ");
    out.push({ side, after: moves.slice(0, at), options: [{ san: moves[at], ...tally(top[1]) }] });
  }
  return out;
}

const numbered = (moves: string[]) => moves.map((m, i) => (i % 2 ? m : `${i / 2 + 1}. ${m}`)).join(" ");

/** "When White starts 1. d4". */
export function choiceSpot(c: Choice, plain = false) {
  if (!c.after.length) return "Your first move as White";
  if (plain) return c.after.length === 1 ? `When White starts with ${sanWords(c.after[0])}` : `After ${c.after.map(sanWords).join(", ")}`;
  return c.after.length === 1 ? `When White starts ${numbered(c.after)}` : `After ${numbered(c.after)}`;
}
/** "1…c5", or "pawn to c5" for a player just starting. */
export const choiceMove = (c: Choice, san: string, plain = false) => (plain ? sanWords(san) : `${(c.after.length >> 1) + 1}${c.after.length % 2 ? "…" : ". "}${san}`);

/** What to take from it: advice when one move clearly does better, otherwise just what this is. */
export function choiceTitle(c: Choice | undefined, plain = false) {
  if (!c?.clear) return "How your openings went";
  const { play, not } = c.clear;
  if (plain) return `Play ${sanWords(play)}, not ${sanWords(not)}`;
  if (!c.after.length) return `Open with ${play}, not ${not}`;
  return c.after.length === 1 ? `Answer ${numbered(c.after)} with ${play}, not ${not}` : `After ${numbered(c.after)}, play ${play}, not ${not}`;
}
/** "won 7 of 9". */
export const won = (s: Score) => `won ${s.win} of ${total(s)}`;

/**
 * An opening lesson that teaches the moves you play: at least three of the month's games went through
 * its whole line. Not one that starts with the move that does worse.
 */
export function openingToLearn<L extends Pick<OpeningLesson, "side" | "learn">>(lessons: L[], games: MonthGame[], openings: Choice[]): L | undefined {
  const starts = (l: L, c: Choice, san: string) => l.side === c.side && lineOf(l).startsWith([...c.after, san].join(" ") + " ");
  const fits = (l: L) => openings.some((c) => (c.clear ? starts(l, c, c.clear.play) : c.options.some((o) => starts(l, c, o.san)))) && !openings.some((c) => c.clear && starts(l, c, c.clear.not));
  const played = (l: L) => games.filter((g) => g.side === l.side && `${g.moves} `.startsWith(lineOf(l))).length;
  return lessons
    .filter(fits)
    .map((l) => ({ l, n: played(l) }))
    .filter((x) => x.n >= 3)
    .sort((a, b) => b.n - a.n)[0]?.l;
}
const lineOf = (l: Pick<OpeningLesson, "learn">) => l.learn.map(([san]) => san.replace(/[+#?!]/g, "") + " ").join("");

// ---- The report ------------------------------------------------------------------------------------

export type MonthReport = Score & {
  month: Month;
  games: number;
  /** Days you played, and days you reviewed or trained. */
  played: number;
  trained: number;
  /** Too little happened to say more than that. */
  quiet: boolean;
  rating?: RatingChange;
  accuracy?: Accuracy;
  cost: Cost;
  openings: Choice[];
};

export type ReportInput = {
  month: Month;
  beginner: boolean;
  /** This month's games and, for the rating it started from, some of the ones before. */
  games: MonthGame[];
  /** Your reviewed games, this month's and the month before's. */
  digests: Digest[];
  /** Days trained, "2026-12-20". */
  days: string[];
};

export function buildReport({ month, beginner, games, digests, days }: ReportInput): MonthReport {
  const sorted = [...games].sort((a, b) => a.end - b.end);
  const all = sorted.filter((g) => within(g.end, month));
  const online = all.filter((g) => g.source !== "matewise");
  const mine = online.length ? online : all; // games against bots say little next to real ones
  const accuracyIn = (m: Month) => digests.flatMap((d) => (within(d.end, m) && d.accuracy !== undefined ? [d.accuracy] : []));
  const compared = choices(online);
  return {
    month,
    games: mine.length,
    ...tally(mine),
    played: new Set(mine.map((g) => new Date(g.end).toDateString())).size,
    trained: new Set(days.filter((d) => d.startsWith(`${month}-`))).size,
    quiet: mine.length < MIN_GAMES,
    rating: ratingChange(online, sorted.filter((g) => g.end < monthStart(month))),
    accuracy: accuracyChange(accuracyIn(month), accuracyIn(addMonths(month, -1))),
    cost: monthCost(digests, month, beginner),
    openings: compared.length ? compared : habits(online),
  };
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** The first swipe's words: your rating as it is, up or down. */
export function wentText(r: MonthReport) {
  const name = monthName(r.month);
  // The rating is one kind of game; the counts are of all of them.
  const all = r.rating && r.rating.games < r.games ? `${plural(r.games, "game")} in all, ` : "";
  const days = `${all}${plural(r.played, "day")} played${r.trained ? `, ${plural(r.trained, "day")} trained` : ""}`;
  const last = monthName(addMonths(r.month, -1));
  const a = r.accuracy;
  const accuracy = a && `Accuracy ${a.value}%${a.change === "same" ? `, about the same as ${last}` : a.change === "up" ? `, better than ${last}` : a.change === "down" ? `, lower than ${last}` : ` in ${plural(a.games, "reviewed game")}`}`;
  if (!r.rating) return { title: `Your ${name}`, big: String(r.games), detail: r.games === 1 ? "game played" : "games played", days, accuracy };
  const { from, to, games, timeClass } = r.rating;
  const by = to - from;
  return {
    title: `Your ${timeClass} rating ${by > 0 ? "went up" : by < 0 ? "went down" : "stayed the same"}`,
    big: by ? `${by > 0 ? "+" : "−"}${Math.abs(by)}` : String(to),
    detail: by ? `${from} to ${to} in ${plural(games, "game")}` : `after ${plural(games, "game")}`,
    days,
    accuracy,
  };
}

/** What Home says about it: "114 games, one habit to fix and a brilliant move." */
export function teaser(r: MonthReport, best?: Pick<ReportMoment, "cls">) {
  const parts = [
    r.games ? plural(r.games, "game") : `${plural(r.trained, "day")} of training`,
    ...(!r.quiet && r.cost.ready && r.cost.top ? ["one habit to fix"] : []),
    ...(!r.quiet && best ? [best.cls === "brilliant" ? "a brilliant move" : "a move to be proud of"] : []),
  ];
  return `${parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0]}.`;
}

const ENDED = { win: "a game you won", loss: "a game you lost", draw: "a game you drew" };
/** "Move 28, a game you lost". */
export const whereText = (m: ReportMoment) => `Move ${m.fen.split(" ")[5]}, ${m.result ? ENDED[m.result] : "one of your games"}`;

export type ReportPage = "quiet" | "went" | "cost" | "best" | "openings" | "plan";
/** The swipes there's something to say on. `onPhone`: how many of the month's games are here to review. */
export function reportPages(r: MonthReport, best: boolean, onPhone: number, plan: boolean): ReportPage[] {
  if (r.quiet) return ["quiet"];
  const cost = r.cost.ready || onPhone >= MIN_GAMES;
  return ["went", ...(cost ? ["cost" as const] : []), ...(best ? ["best" as const] : []), ...(r.openings.length ? ["openings" as const] : []), ...(plan ? ["plan" as const] : [])];
}

/** The games to keep once a month is over: its own, and the last of each kind before it. */
export function keepGames(games: MonthGame[], month: Month): MonthGame[] {
  const last = new Map<string, MonthGame>();
  for (const g of games) {
    const kind = `${g.source} ${g.timeClass}`;
    if (g.end < monthStart(month) && g.after !== undefined && g.end > (last.get(kind)?.end ?? 0)) last.set(kind, g);
  }
  return [...last.values(), ...games.filter((g) => within(g.end, month))].sort((a, b) => a.end - b.end);
}

/** Past months there's something to say about, newest first. */
export function reportMonths(ends: number[], days: string[], now: number): Month[] {
  const current = monthOf(now);
  return [...new Set([...ends.map(monthOf), ...days.map((d) => d.slice(0, 7))])].filter((m) => isMonth(m) && m < current).sort().reverse();
}

// ---- Moments ---------------------------------------------------------------------------------------

/** One of your positions, with what to say next to it. */
export type ReportMoment = Pick<Moment, "ply" | "fen" | "played" | "answer" | "label" | "mark" | "cls"> & { gameId: string; side: Side; result?: MonthGame["out"]; note: string };

const pick = (gameId: string, side: Side, result: MonthGame["out"], m: Moment, note: string): ReportMoment => ({
  gameId,
  side,
  result,
  note,
  ply: m.ply,
  fen: m.fen,
  played: m.played,
  answer: m.answer,
  label: m.label,
  mark: m.mark,
  cls: m.cls,
});

/** The game's dearest moment to replay on what cost you most. Its note never names the better move. */
export function costMoment(gameId: string, review: Review, lesson: Lesson, result: MonthGame["out"], about: About, beginner: boolean): ReportMoment | undefined {
  const m = reviewMoments(review, lesson, beginner)
    .filter((t) => t.kind === "mistake" && t.answer && (about.topic ? t.plain?.topic === about.topic : t.theme === about.theme))
    .sort((a, b) => b.winBefore - b.winAfter - (a.winBefore - a.winAfter))[0];
  if (!m) return undefined;
  const said = (beginner ? m.plain?.problem : review.moves[m.ply - 1].problem) ?? "";
  const safe = said && !namesMove(said, m.answer!.san);
  return pick(gameId, lesson.side, result, m, safe ? said : beginner ? "The arrow is the move you played. There was a much better one." : `You played ${m.played.san}. There was a much better move.`);
}

/** The game with your move of the month: a brilliant one first, then the one that left you best placed. */
export const bestGame = (digests: Digest[], month: Month): Digest | undefined =>
  digests.filter((d) => d.best && within(d.end, month)).sort((a, b) => Number(b.best!.brilliant) - Number(a.best!.brilliant) || b.best!.win - a.best!.win || b.end - a.end)[0];

/** Your best move of a game, and why it was good. */
export function bestMoment(gameId: string, review: Review, side: Side, result: MonthGame["out"], beginner: boolean): ReportMoment | undefined {
  const m = bestMoveOf(review, side);
  if (!m) return undefined;
  const plain = beginner ? plainFor(review, m.ply) : undefined;
  return pick(gameId, side, result, m, plain ? plainText(plain) : (review.moves[m.ply - 1].explanation ?? ""));
}
