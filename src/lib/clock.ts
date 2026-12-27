// What the clock says about a game: how long each move took and how much time was left. Chess.com and
// Lichess write it into the PGN after every move. It tells a mistake played in two seconds with minutes
// to spare from one made with the flag about to fall, which need different cures.

export type Clock = {
  /** Seconds each side started with, and gets back per move. */
  base: number;
  inc: number;
  /** Seconds left after each ply. */
  left: number[];
  /** Seconds each ply took. */
  spent: number[];
};

/** Undefined when the game has no clock for every move, or is played over days. */
export function clockOf(pgn: string, plies: number): Clock | undefined {
  const control = /\[TimeControl "(\d+)(?:\+(\d+))?"\]/.exec(pgn);
  if (!control) return undefined;
  const base = Number(control[1]);
  const inc = Number(control[2] ?? 0);
  const left = [...pgn.matchAll(/\[%clk (\d+):(\d{1,2}):(\d{1,2}(?:\.\d+)?)\]/g)].map((m) => Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]));
  if (!base || !plies || left.length !== plies) return undefined;
  // Lichess rounds to the second, so a premove can come out a little below zero.
  const spent = left.map((now, i) => Math.max(0, (i < 2 ? base : left[i - 2]) - now + (i < 2 && now >= base ? 0 : inc)));
  return { base, inc, left, spent };
}

export type Pace = "rushed" | "short" | "long";

/** The first moves of a game don't count, as most know them by heart. */
const OPENING = 8;
/** Shorter games than this are all haste. */
const BULLET = 120;
/** Under this many seconds a move is played on instinct: 3 in a 3-minute game, 5 in ten minutes, 10 in thirty. */
const quick = (c: Clock) => Math.min(10, Math.max(3, Math.round(c.base / 120)));
/** What this side's moves usually took in this game. */
function usualPace(c: Clock, ply: number) {
  const own = c.spent.filter((_, i) => i >= OPENING && i % 2 === ply % 2).sort((a, b) => a - b);
  return own[Math.floor(own.length / 2)] ?? 0;
}
/** Little enough time left that there was no choice but to hurry. */
const low = (c: Clock) => Math.min(60, Math.max(10, c.base * 0.1));

/**
 * How a move was played, when that says something: "rushed" with plenty of time on the clock, "short"
 * of time, or after a "long" think. In real games about half of all moves take a few seconds, so rushed
 * also means much faster than the player's other moves in that game.
 */
export function paceOf(c: Clock, ply: number): Pace | undefined {
  if (ply < OPENING) return undefined;
  const before = c.left[ply - 2];
  if (before <= low(c)) return "short";
  if (c.base >= BULLET && c.spent[ply] <= quick(c) && c.spent[ply] <= usualPace(c, ply) / 2 && before >= c.base * 0.3) return "rushed";
  if (c.spent[ply] >= Math.max(20, c.base * 0.1)) return "long";
  return undefined;
}

/** "48 seconds", "1 second", "2:31". */
export function timeText(seconds: number): string {
  const s = Math.round(seconds);
  if (s < 60) return s <= 0 ? "less than a second" : s === 1 ? "1 second" : `${s} seconds`;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const two = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
}

/** The clock's side of a mistake at a 0-based ply, or nothing. */
export function clockNote(c: Clock, ply: number): string | undefined {
  const pace = paceOf(c, ply);
  const before = timeText(c.left[ply - 2]);
  const took = timeText(c.spent[ply]);
  if (pace === "rushed") return `You played this in ${took}, with ${before} on your clock.`;
  if (pace === "short") return `You had ${before} left here.`;
  if (pace === "long") return `You thought about this for ${took}.`;
  return undefined;
}

export type PaceCount = { mistakes: number; rushed: number; short: number; /** Share of all this side's moves that were rushed, 0 to 1. */ haste: number };

/** How your mistakes, by 0-based ply, were played. */
export function countPace(c: Clock, mistakes: number[]): PaceCount {
  const of = (p: Pace) => mistakes.filter((ply) => paceOf(c, ply) === p).length;
  const all = mistakes.length ? c.spent.map((_, i) => i).filter((i) => i >= OPENING && i % 2 === mistakes[0] % 2) : [];
  return { mistakes: mistakes.length, rushed: of("rushed"), short: of("short"), haste: all.length ? all.filter((i) => paceOf(c, i) === "rushed").length / all.length : 0 };
}

/** A game's mistakes in terms of time, when most of them have the same cause, and what to do about it. */
export function paceStory({ mistakes, rushed, short, haste }: PaceCount): string | undefined {
  if (mistakes < 2) return undefined;
  const of = (n: number) => (n === mistakes ? (n === 2 ? "Both" : `All ${n}`) : `${n} of your ${mistakes}`);
  const noun = (n: number) => (n === mistakes ? " of your mistakes" : " mistakes");
  // Twice as often as in the moves that went well enough, or haste isn't the reason.
  if (rushed >= 2 && rushed * 2 >= mistakes && rushed / mistakes >= haste * 2) return `${of(rushed)}${noun(rushed)} came within seconds, with plenty of time on your clock. Before you move, look at what their last move does.`;
  if (short >= 2 && short * 2 >= mistakes) return `${of(short)}${noun(short)} came when you were almost out of time. Play the easy moves faster, and you’ll have time for these.`;
  return undefined;
}

/** For a lost game: at least half your time was never used, and by its end you'd made two mistakes or more. */
export function unusedStory(c: Clock, mistakes: number[]): string | undefined {
  if (mistakes.length < 2 || c.base < BULLET) return undefined;
  const end = c.left.findLast((_, i) => i % 2 === mistakes[0] % 2) ?? 0;
  if (end < c.base / 2) return undefined;
  return `You lost with ${timeText(end)} of your ${timeText(c.base)} still on the clock. There was time to look twice at each big decision.`;
}
