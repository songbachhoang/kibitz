// Your openings, worked out from your own games: the positions you keep reaching, the move you keep
// getting wrong, what your opponents really answer, and what to practise. Positions count by what's on
// the board, so two move orders into the same one are the same line. It says a move costs you only when
// you played it three times or more and Stockfish agrees on a second, deeper look.
import { Chess } from "chess.js";
import { acceptsMove, forSide, uciToSan } from "./analysis";
import { resultFor } from "./importers";
import { firstMoves } from "./opening-lesson";
import { bookMoves, moveLabel } from "./opening-trainer";
import { START_FEN, openingAt } from "./openings";
import { positionKey } from "./position-key.mjs";
import type { Puzzle } from "./practice";
import { dayAfter, INTERVALS } from "./srs";
import { bestCapture, VALUE } from "./tactics";
import type { GameMeta, PositionEval, Side } from "./types";

/** How far into a game its opening goes: ten moves each. */
export const PLIES = 20;
export const MAX_LINE_GAMES = 200;
export const LINE_MONTHS = 3;
/** Fewer games than this say nothing about what you usually play. */
export const ENOUGH = 10;

/** Played this often, a move is a habit rather than a slip. */
const REPEAT = 3;
/** Points of winning chance a move has to lose to count as a mistake here. */
const COSTLY = 7;
/** A gambit gives something up on purpose, so it has to lose more before it's a mistake and not a choice. */
const COSTLY_GAMBIT = 12;
const costlyAt = (to: string) => (/Gambit(?! (?:Accepted|Declined))/.test(openingAt(to) ?? "") ? COSTLY_GAMBIT : COSTLY);
/** Within this many points of the best move, it's about as good. */
const CLOSE = 3;

type Score = { win: number; draw: number; loss: number };

// ---- Games -----------------------------------------------------------------------------------------

/** What's kept of a game: its first moves, and the key of the position before each and after the last. */
export type LineGame = { id: string; end: number; side: Side; out?: "win" | "loss" | "draw"; moves: string; keys: string };

/** Positions already played out, by the moves that lead there. Most openings share their first few. */
export type Walked = Map<string, { fen: string; key: string }>;

/** Undefined for a game that doesn't start from the usual position, or ended before you moved. */
export function lineGame(g: GameMeta, side: Side, walked: Walked = new Map()): LineGame | undefined {
  if (g.variant) return undefined;
  const sans = firstMoves(g.pgn, PLIES);
  if (!sans || sans.length < (side === "w" ? 1 : 2)) return undefined;
  const keys = [positionKey(START_FEN)];
  const moves: string[] = [];
  let board: Chess | undefined;
  let fen = START_FEN;
  for (const san of sans) {
    const id = [...moves, san].join(" ");
    let at = walked.get(id);
    if (at) board = undefined;
    else {
      board ??= new Chess(fen);
      try {
        board.move(san);
      } catch {
        break;
      }
      at = { fen: board.fen(), key: positionKey(board.fen()) };
      walked.set(id, at);
    }
    fen = at.fen;
    keys.push(at.key);
    moves.push(san);
  }
  return { id: g.id, end: g.endTime, side, out: resultFor(g.result, side), moves: moves.join(" "), keys: keys.join(" ") };
}

/** The newest games of the last three months, each once. */
export function keepLineGames(games: LineGame[], now: number): LineGame[] {
  const from = new Date(now);
  from.setMonth(from.getMonth() - LINE_MONTHS);
  const by = new Map(games.map((g) => [g.id, g]));
  return [...by.values()]
    .filter((g) => g.end >= from.getTime())
    .sort((a, b) => b.end - a.end)
    .slice(0, MAX_LINE_GAMES);
}

const turnAt = (ply: number): Side => (ply % 2 ? "b" : "w");

/** The position after these moves. Throws when they can't be played. */
export function fenAfter(path: string[]): string {
  const c = new Chess();
  for (const san of path) c.move(san);
  return c.fen();
}

// ---- Positions -------------------------------------------------------------------------------------

export type SpotMove = Score & { san: string; games: number; /** Key of the position it leads to. */ to: string };
/** A position your games reached, with whoever's move it is: what was played there, most often first. */
export type Spot = {
  key: string;
  /** Your side in these games. */
  side: Side;
  /** 0-based ply of the move to play. */
  ply: number;
  /** The most common way there. */
  path: string[];
  games: number;
  moves: SpotMove[];
};

export type Spots = { yours: Map<string, Spot>; theirs: Map<string, Spot> };

/** Every position of these games. The same one with White and with Black is two spots, as whose move it is differs. */
export function spotsOf(games: LineGame[]): Spots {
  type Draft = { key: string; side: Side; paths: Map<string, number>; games: number; moves: Map<string, SpotMove> };
  const drafts = { yours: new Map<string, Draft>(), theirs: new Map<string, Draft>() };
  for (const g of games) {
    const sans = g.moves.split(" ");
    const keys = g.keys.split(" ");
    const seen = new Set<string>();
    sans.forEach((san, i) => {
      if (seen.has(keys[i])) return; // back in the same position: one game still counts once
      seen.add(keys[i]);
      const into = turnAt(i) === g.side ? drafts.yours : drafts.theirs;
      const d = into.get(keys[i]) ?? { key: keys[i], side: g.side, paths: new Map(), games: 0, moves: new Map() };
      const path = sans.slice(0, i).join(" ");
      d.games++;
      d.paths.set(path, (d.paths.get(path) ?? 0) + 1);
      const m = d.moves.get(san) ?? { san, games: 0, to: keys[i + 1], win: 0, draw: 0, loss: 0 };
      m.games++;
      if (g.out) m[g.out]++;
      d.moves.set(san, m);
      into.set(keys[i], d);
    });
  }
  const finish = (all: Map<string, Draft>) =>
    new Map(
      [...all].map(([key, d]): [string, Spot] => {
        const path = [...d.paths].sort((a, b) => b[1] - a[1])[0][0];
        const moves = [...d.moves.values()].sort((a, b) => b.games - a.games);
        const list = path ? path.split(" ") : [];
        return [key, { key, side: d.side, ply: list.length, path: list, games: d.games, moves }];
      }),
    );
  return { yours: finish(drafts.yours), theirs: finish(drafts.theirs) };
}

// ---- What you chose --------------------------------------------------------------------------------

/**
 * A move you settled on, by the key of its position. `kept`: Stockfish has a better one and you'd rather
 * play this. It has the moves that lead there, so it outlives the games it came from.
 */
export type LinePick = { san: string; path: string[]; at: number; kept?: boolean; /** What you used to play. */ was?: string };
export type LinePicks = Record<string, LinePick>;
/** Practice, by position key: how often in a row you had it right, and when it's back. */
export type LineRuns = Record<string, { box: number; due: number }>;

export const isLinePick = (p: LinePick) => {
  try {
    const c = new Chess(fenAfter(p.path));
    return !!c.move(p.san);
  } catch {
    return false;
  }
};

/** Whether these moves go through one you've since replaced: you won't be there again. */
const leftBehind = (path: string[], picks: LinePicks) => {
  const line = `${path.join(" ")} `;
  return Object.values(picks).some((p) => path.length > p.path.length && (!p.path.length || line.startsWith(`${p.path.join(" ")} `)) && path[p.path.length] !== p.san && path[p.path.length] === p.was);
};

/** What you play here: the move you chose, else the one you play most of the time. */
export function usual(spot: Spot | undefined, picks: LinePicks): { san: string; picked: boolean } | undefined {
  if (!spot) return undefined;
  const pick = picks[spot.key];
  if (pick) return { san: pick.san, picked: true };
  const [top] = spot.moves;
  return top.games >= REPEAT && top.games / spot.games >= 0.6 ? { san: top.san, picked: false } : undefined;
}

// ---- Stockfish -------------------------------------------------------------------------------------

/** The engine's view of positions, by key. */
export type LineEvals = Record<string, PositionEval>;
export type Check = { key: string; fen: string; depth: number };

export const LOOK = 12;
export const CONFIRM = 16;
const MAX_CHECKS = 160;
/** How many of the book's moves are looked at as one to change to. */
const BOOK = 4;

/** Points of winning chance lost by going from one position to the next, for `side`. Undefined until both are known. */
function lossOf(evals: LineEvals, from: string, to: string, side: Side, depth = LOOK): number | undefined {
  const [a, b] = [evals[from], evals[to]];
  if (!a || !b || a.depth < depth || b.depth < depth) return undefined;
  return Math.max(0, forSide(a, side) - forSide(b, side));
}

const known = (evals: LineEvals, c: Check) => (evals[c.key]?.depth ?? 0) >= c.depth;

/**
 * Positions for the engine to look at next: first a quick look at every move you repeat, then a deeper
 * one at those that seem to cost you, together with the moves that could take their place. Empty once
 * there's nothing left to find out.
 */
export function toCheck(spots: Spots, evals: LineEvals): Check[] {
  const all = [...spots.yours.values()].sort((a, b) => b.games - a.games || a.ply - b.ply);
  const quick = new Map<string, Check>();
  const deep = new Map<string, Check>();
  for (const s of all) {
    const often = s.moves.filter((m) => m.games >= REPEAT || (isOpen(s) && m.games >= 1)).slice(0, 4);
    if (!often.length || quick.size >= MAX_CHECKS) continue;
    const fen = fenAfter(s.path);
    const after = (san: string, depth: number): Check => {
      const next = new Chess(fen);
      next.move(san);
      return { key: positionKey(next.fen()), fen: next.fen(), depth };
    };
    quick.set(s.key, { key: s.key, fen, depth: LOOK });
    for (const m of often) quick.set(m.to, after(m.san, LOOK));
    const doubtful = often.filter((m) => m.games >= REPEAT && (lossOf(evals, s.key, m.to, s.side) ?? 0) >= costlyAt(m.to) - 2);
    if (!doubtful.length) continue;
    const others = [...new Set([...doubtful.map((m) => m.san), ...s.moves.filter((m) => m.games >= 2).map((m) => m.san).slice(0, 3), ...bookMoves(fen).slice(0, BOOK).map((m) => bare(m.san))])];
    deep.set(s.key, { key: s.key, fen, depth: CONFIRM });
    for (const san of others) {
      const c = after(san, CONFIRM);
      deep.set(c.key, c);
    }
  }
  const missing = [...quick.values()].filter((c) => !known(evals, c));
  return missing.length ? missing : [...deep.values()].filter((c) => !known(evals, c));
}

// ---- Mistakes -------------------------------------------------------------------------------------

export type LineMistake = { spot: Spot; move: SpotMove; /** Points of winning chance it loses. */ loss: number; /** What to play instead. */ better: string };

/**
 * The move to change to: one you've played yourself, else the book's, else Stockfish's own. One that
 * gives something up (a gambit a master would play) only when nothing else is as good.
 */
export function betterMove(spot: Spot, evals: LineEvals, not?: string): string | undefined {
  const at = evals[spot.key];
  if (!at) return undefined;
  const fen = at.fen;
  const good = (san: string) => {
    if (san === not) return false;
    const c = new Chess(fen);
    c.move(san);
    const lost = lossOf(evals, spot.key, positionKey(c.fen()), spot.side, Math.min(at.depth, CONFIRM));
    return lost !== undefined && lost <= CLOSE;
  };
  const best = uciToSan(fen, at.best);
  const all = [
    ...spot.moves.filter((m) => m.games >= 2 && good(m.san)).map((m) => m.san),
    ...bookMoves(fen).slice(0, BOOK).map((m) => bare(m.san)).filter(good),
    ...(best !== undefined && bare(best) !== not ? [bare(best)] : []),
  ];
  return all.find((san) => !gives(fen, san)) ?? all[0];
}

/** Whether they can win material right after this move, more than it took. */
function gives(fen: string, san: string) {
  const m = new Chess(fen).move(san);
  return bestCapture(m.after).gain > (m.captured ? VALUE[m.captured] : 0);
}
const bare = (san: string) => san.replace(/[+#]$/, "");

/**
 * The moves you repeat that cost you, worst first: how much each loses, times how often. A mistake that
 * mostly comes after another one stays out, as changing the first move takes you somewhere else. So does
 * one you've dealt with, unless `all`.
 */
export function lineMistakes(games: LineGame[], spots: Spots, evals: LineEvals, picks: LinePicks, all = false): LineMistake[] {
  const found: LineMistake[] = [];
  for (const spot of spots.yours.values())
    for (const move of spot.moves) {
      if (move.games < REPEAT) break;
      const loss = lossOf(evals, spot.key, move.to, spot.side, CONFIRM);
      if (loss === undefined || loss < costlyAt(move.to)) continue;
      if (picks[spot.key]?.san === move.san) continue; // you'd rather keep it
      const better = betterMove(spot, evals, move.san);
      if (better) found.push({ spot, move, loss, better });
    }
  const at = new Map(found.map((m) => [`${m.spot.key} ${m.move.san}`, m]));
  const after = new Map<LineMistake, number>(); // games where an earlier mistake led to this one
  for (const g of games) {
    const sans = g.moves.split(" ");
    const keys = g.keys.split(" ");
    let earlier = false;
    sans.forEach((san, i) => {
      const m = turnAt(i) === g.side ? at.get(`${keys[i]} ${san}`) : undefined;
      if (!m) return;
      if (earlier) after.set(m, (after.get(m) ?? 0) + 1);
      earlier = true;
    });
  }
  return found
    .filter((m) => (after.get(m) ?? 0) <= m.move.games / 2 && (all || !picks[m.spot.key]))
    .sort((a, b) => b.loss * b.move.games - a.loss * a.move.games);
}

/** Met five times or more without a move you play even half the time. Your first move is a choice, not a gap. */
const isOpen = (s: Spot) => s.ply >= 2 && s.games >= 5 && s.moves[0].games / s.games < 0.5;

export type OpenSpot = { spot: Spot; /** Moves to choose from, best first: yours that hold up, and the better move. */ options: string[] };
/** Places where you play something else every time, met most often first. */
export function openSpots(spots: Spots, evals: LineEvals, picks: LinePicks): OpenSpot[] {
  return [...spots.yours.values()]
    .filter((s) => isOpen(s) && !picks[s.key] && evals[s.key] && !leftBehind(s.path, picks))
    .map((spot) => {
      const mine = spot.moves
        .map((m) => ({ san: m.san, games: m.games, loss: lossOf(evals, spot.key, m.to, spot.side) }))
        .filter((m): m is typeof m & { loss: number } => m.loss !== undefined && m.loss <= CLOSE)
        .sort((a, b) => b.games - a.games || a.loss - b.loss)
        .map((m) => m.san);
      const better = betterMove(spot, evals);
      return { spot, options: [...new Set([...mine, ...(better ? [better] : [])])].slice(0, 3) };
    })
    .filter((o) => o.options.length > 0)
    .sort((a, b) => b.spot.games - a.spot.games);
}

// ---- The lines you play ---------------------------------------------------------------------------

export type LineRow = Score & { side: Side; path: string[]; games: number };

const add = (into: Score & { games: number }, g: LineGame) => {
  into.games++;
  if (g.out) into[g.out]++;
};

/** What you play on one side, by the first move each: "1.e4 e5", most games first. */
export function lineRows(games: LineGame[], side: Side): LineRow[] {
  const by = new Map<string, LineRow>();
  for (const g of games) {
    const path = g.moves.split(" ").slice(0, 2);
    if (g.side !== side || path.length < 2) continue;
    const row = by.get(path.join(" ")) ?? { side, path, games: 0, win: 0, draw: 0, loss: 0 };
    add(row, g);
    by.set(path.join(" "), row);
  }
  return [...by.values()]
    .filter((r) => r.games >= REPEAT)
    .sort((a, b) => b.games - a.games)
    .slice(0, 6);
}

export type ReplyState = "fix" | "open" | "new" | "solid";
export type Reply = {
  san: string;
  games: number;
  /** What you play against it, when you have a usual move. */
  answer?: string;
  /** Undefined when you haven't met it often enough to say. */
  state?: ReplyState;
  /** Key of the position it leaves you in. */
  key: string;
};
export type LineView = LineRow & {
  /** Your own next move, when it's your turn after the path: the line goes on from there. */
  goOn?: string;
  /** 0-based ply of the replies. */
  ply: number;
  replies: Reply[];
};

/** One line: how it went, what you go on with, and what they really answer. */
export function lineView(path: string[], side: Side, games: LineGame[], spots: Spots, evals: LineEvals, picks: LinePicks, mistakes: LineMistake[]): LineView {
  const line = path.join(" ");
  const row: LineRow = { side, path, games: 0, win: 0, draw: 0, loss: 0 };
  let key: string | undefined;
  for (const g of games)
    if (g.side === side && `${g.moves} `.startsWith(`${line} `)) {
      add(row, g);
      key ??= g.keys.split(" ")[path.length];
    }
  let ply = path.length;
  let goOn: string | undefined;
  if (key && turnAt(ply) === side) {
    const spot = spots.yours.get(key);
    const mine = usual(spot, picks) ?? (spot && { san: spot.moves[0].san });
    goOn = mine?.san;
    key = spot?.moves.find((m) => m.san === goOn)?.to;
    ply++;
  }
  const theirs = key ? spots.theirs.get(key) : undefined;
  const costly = new Set(mistakes.map((m) => m.spot.key));
  const replies = (theirs?.moves ?? []).slice(0, 5).map((m): Reply => {
    const spot = spots.yours.get(m.to);
    const mine = usual(spot, picks);
    const to = mine && spot?.moves.find((x) => x.san === mine.san)?.to;
    const lost = spot && to ? lossOf(evals, spot.key, to, side) : undefined;
    const state: ReplyState | undefined =
      spot && picks[spot.key] && !picks[spot.key].kept
        ? "new"
        : costly.has(m.to)
          ? "fix"
          : spot && !mine && isOpen(spot)
            ? "open"
            : lost !== undefined && lost < costlyAt(m.to)
              ? "solid"
              : undefined;
    return { san: m.san, games: m.games, answer: mine?.san, state, key: m.to };
  });
  return { ...row, goOn, ply, replies };
}

// ---- Practice -------------------------------------------------------------------------------------

export type PracticeItem = {
  key: string;
  path: string[];
  /** The move to find (SAN). */
  answer: string;
  /** Others that count as right (SAN). */
  also: string[];
  /** Their last move, and in how many of your games it came there. Missing in a line you're new to. */
  met?: { games: number; of: number };
  /** A move you chose, or what comes after it. */
  fresh: boolean;
};

export const SESSION = 8;

/** Your moves here that hold up, besides the one to find. */
function alsoGood(spot: Spot, evals: LineEvals, answer: string): string[] {
  const at = evals[spot.key];
  const own = spot.moves.filter((m) => (lossOf(evals, spot.key, m.to, spot.side) ?? Infinity) <= CLOSE).map((m) => m.san);
  const engine = at ? [at.best, at.second?.move].filter((u): u is string => !!u && acceptsMove(at, u)).map((u) => bare(uciToSan(at.fen, u) ?? answer)) : [];
  return [...new Set([...own, ...engine])].filter((san) => san !== answer);
}

/**
 * After a move you've only just chosen there are no games yet: the replies you met after your old move
 * that are still theory, else the book's own, each with the book's answer.
 */
function newLine(key: string, pick: LinePick, spots: Spots): PracticeItem[] {
  const path = [...pick.path, pick.san];
  const fen = fenAfter(path);
  const here = positionKey(fen);
  if ((spots.theirs.get(here)?.games ?? 0) >= REPEAT) return []; // your games say it from here
  const met = new Map<string, number>();
  for (const m of spots.yours.get(key)?.moves ?? []) for (const r of spots.theirs.get(m.to)?.moves ?? []) met.set(r.san, (met.get(r.san) ?? 0) + r.games);
  const book = bookMoves(fen).map((m) => bare(m.san));
  const replies = [...[...met].sort((a, b) => b[1] - a[1]).map(([san]) => san), ...book.slice(0, 1)].filter((san, i, all) => book.includes(san) && all.indexOf(san) === i);
  return replies.slice(0, 3).flatMap((reply) => {
    const to = [...path, reply];
    const at = fenAfter(to);
    const [answer, ...rest] = bookMoves(at).map((m) => bare(m.san));
    return answer ? [{ key: positionKey(at), path: to, answer, also: rest, fresh: true }] : [];
  });
}

const reached = (spots: Spots, spot: Spot): PracticeItem["met"] => {
  const before = spot.path.length ? [...spots.theirs.values()].find((t) => t.side === spot.side && t.ply === spot.ply - 1 && t.path.join(" ") === spot.path.slice(0, -1).join(" ")) : undefined;
  const games = before?.moves.find((m) => m.san === spot.path.at(-1))?.games;
  return before && games ? { games, of: before.games } : undefined;
};

/**
 * What to practise, in order: moves you chose and what follows them, then the positions where you don't
 * always play your own move. What you always get right stays out, and so does one that isn't back yet.
 * `within` is a line you asked for: everything in it, due or not.
 */
export function practiceItems(spots: Spots, evals: LineEvals, picks: LinePicks, runs: LineRuns, now: number, within?: { path: string[]; side: Side }): PracticeItem[] {
  const out = new Map<string, PracticeItem>();
  const put = (i: PracticeItem) => void (out.has(i.key) || out.set(i.key, i));
  const chosen = Object.entries(picks)
    .filter(([, p]) => !p.kept)
    .sort((a, b) => b[1].at - a[1].at);
  for (const [key, pick] of chosen) {
    const spot = spots.yours.get(key);
    put({ key, path: spot?.path ?? pick.path, answer: pick.san, also: spot ? alsoGood(spot, evals, pick.san).filter((san) => san !== pick.was) : [], met: spot && reached(spots, spot), fresh: true });
    newLine(key, { ...pick, path: spot?.path ?? pick.path }, spots).forEach(put);
  }
  for (const spot of [...spots.yours.values()].sort((a, b) => b.games - a.games)) {
    const mine = usual(spot, picks);
    if (!mine || mine.picked || spot.ply < 2 || spot.games < 4) continue; // your first move is a choice, not something to remember
    if (leftBehind(spot.path, picks)) continue;
    const top = spot.moves[0];
    if (!within && top.games / spot.games >= 0.9) continue;
    if ((lossOf(evals, spot.key, top.to, spot.side) ?? Infinity) >= costlyAt(top.to)) continue; // one to fix, not to practise
    put({ key: spot.key, path: spot.path, answer: mine.san, also: alsoGood(spot, evals, mine.san), met: reached(spots, spot), fresh: false });
  }
  const line = within?.path.join(" ");
  return [...out.values()]
    .filter((i) => (within ? turnAt(i.path.length) === within.side && `${i.path.join(" ")} `.startsWith(`${line} `) : (runs[i.key]?.due ?? 0) <= now))
    .slice(0, SESSION);
}

const uciOf = (fen: string, san: string) => {
  const m = new Chess(fen).move(san);
  return m.from + m.to + (m.promotion ?? "");
};

export function practicePuzzle(i: PracticeItem): Puzzle {
  const fen = fenAfter(i.path);
  const also = i.also.map((san) => uciOf(fen, san));
  return {
    id: `line:${i.key}`,
    fen,
    lastMove: i.path.length ? uciOf(fenAfter(i.path.slice(0, -1)), i.path.at(-1)!) : undefined,
    line: [uciOf(fen, i.answer)],
    ...(also.length && { alsoFirst: also }),
  };
}

/** Right the first time: longer until it's back. Anything else: in three days, as the review deck has it tomorrow. */
export function nextRun(run: LineRuns[string] | undefined, right: boolean, now: number): LineRuns[string] {
  const box = right ? Math.min((run?.box ?? -1) + 1, INTERVALS.length - 1) : 0;
  return { box, due: dayAfter(now, right ? INTERVALS[box] : 3) };
}

// ---- In a review ----------------------------------------------------------------------------------

export type LineNote =
  /** The mistake you keep making, for the `count`th time. */
  | { kind: "again"; key: string; ply: number; played: string; better: string; count: number; since: number }
  /** Not the move you usually play here (or chose): it cost you, or it was fine too. */
  | { kind: "left"; key: string; ply: number; played: string; usual: string; picked: boolean; times: number; of: number; fine: boolean };

/**
 * One thing to say about the opening of a reviewed game, or nothing. `lossAt` is what the review has for
 * the move at a 0-based ply. The games before it decide what's usual, so an old review reads the same later.
 */
export function lineNote(game: LineGame, games: LineGame[], evals: LineEvals, picks: LinePicks, lossAt: (ply: number) => number | undefined): LineNote | undefined {
  const others = games.filter((g) => g.id !== game.id);
  const earlier = others.filter((g) => g.end < game.end);
  const mistakes = new Map(lineMistakes([...others, game], spotsOf([...others, game]), evals, picks, true).map((m) => [`${m.spot.key} ${m.move.san}`, m]));
  const before = spotsOf(earlier).yours;
  const sans = game.moves.split(" ");
  const keys = game.keys.split(" ");
  let left: LineNote | undefined;
  for (const [ply, san] of sans.entries()) {
    if (turnAt(ply) !== game.side) continue;
    const key = keys[ply];
    const spot = before.get(key);
    const m = mistakes.get(`${key} ${san}`);
    const times = spot?.moves.find((x) => x.san === san)?.games ?? 0;
    if (m && times >= 1) {
      const pick = picks[key];
      return { kind: "again", key, ply, played: san, better: pick?.san ?? m.better, count: times + 1, since: Math.min(...earlier.filter((g) => plays(g, key, san)).map((g) => g.end)) };
    }
    if (left || !spot || ply < 2) continue; // trying another first move isn't leaving a line
    const pick = picks[key] && picks[key].at < game.end ? picks[key] : undefined;
    const [top] = spot.moves;
    const own = pick?.san ?? (spot.games >= 4 && top.games / spot.games >= 0.7 ? top.san : undefined);
    if (!own || own === san) continue;
    const to = spot.moves.find((x) => x.san === own)?.to;
    if (to && (lossOf(evals, key, to, game.side) ?? 0) >= COSTLY) continue; // nothing to go back to
    const loss = lossAt(ply);
    if (loss === undefined || (loss > CLOSE && loss < COSTLY)) continue;
    left = { kind: "left", key, ply, played: san, usual: own, picked: !!pick, times: spot.moves.find((x) => x.san === own)?.games ?? 0, of: spot.games, fine: loss <= CLOSE };
  }
  return left;
}

function plays(g: LineGame, key: string, san: string) {
  const i = g.keys.split(" ").indexOf(key);
  return i >= 0 && g.moves.split(" ")[i] === san;
}

/** "2nd", "42nd". */
export function nth(n: number) {
  const end = n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
  return `${n}${end}`;
}

/** "1.e4 e5 2.Nf3" */
export const pathText = (path: string[]) => path.map((san, i) => (i % 2 ? san : moveLabel(i, san))).join(" ");
