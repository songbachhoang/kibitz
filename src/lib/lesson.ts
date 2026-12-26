// Turns a finished review into a lesson for one player, the way a coach would annotate the game:
// the story of the game phase by phase, the two or three moments that decided it (to replay as
// "find the move"), and one takeaway. Everything comes from the review; nothing is searched again.
import { forSide, playLine } from "./analysis";
import { features, type Theme } from "./positional";
import { pliesBefore } from "./pgn";
import type { MoveClass, MoveReview, PositionEval, Review, Side } from "./types";
import { NAME } from "./tactics";
import { openingPlan, planOf } from "./opening-plans";
import { getStructure, mainStructure, planFor, type StructureId } from "./structures";
import { findTraps, plyLabel, trapLine } from "./traps";

export type Phase = MoveReview["phase"];

export type Chapter = {
  phase: Phase;
  fromMove: number;
  toMove: number;
  /** Evaluation at the end of the chapter, in chess-book symbols (=, ±, −+ …). */
  symbol: string;
  text: string;
};

export type TurningPoint = {
  /** "mistake": find the move you should have played. "highlight": find the strong move you did play. */
  kind: "mistake" | "highlight";
  ply: number;
  /** "42…Bxd5" */
  label: string;
  mark: string;
  cls: MoveClass;
  phase: Phase;
  /** Position to solve, with `side` to move. */
  fen: string;
  played: { san: string; uci: string };
  answer?: { san: string; uci: string; piece: string; from: string; to: string; fenAfter: string };
  /** The annotation, shown once the move is found or revealed. */
  note: string;
  /** The engine's line from the position, numbered like a book. */
  line?: string;
  symbolBefore: string;
  symbolAfter: string;
  winBefore: number;
  winAfter: number;
  theme?: Theme;
};

export type Lesson = {
  side: Side;
  result: "won" | "lost" | "drew" | "unfinished";
  title: string;
  subtitle: string;
  chapters: Chapter[];
  turningPoints: TurningPoint[];
  /** Your best move of the game (brilliant, or the only good one), when there was one. */
  best?: TurningPoint;
  takeaway: { theme: Theme | "clean"; heading: string; principle: string; count: number; total: number };
  /** Every inaccuracy, mistake and blunder of yours: its theme and the winning chances it cost. */
  slips: { ply: number; theme: Theme; loss: number }[];
  /** What the game was about: the opening's plan and the pawn structure's, for your side. */
  plans: {
    opening?: { id: string; name: string; idea: string; plan: string[] };
    structure?: { id: StructureId; name: string; phrase: string; fromMove: number; yours: boolean | null; plan: string[] };
  };
  /** A known opening trap this game ran into: you fell for it, or your opponent did. */
  trap?: LessonTrap;
};

export type LessonTrap = {
  id: string;
  name: string;
  ply: number;
  role: "victim" | "trapper";
  /** Undefined when the game stopped right after the mistake. */
  punished?: boolean;
  text: string;
};

export const MARK: Partial<Record<MoveClass, string>> = { blunder: "??", mistake: "?", inaccuracy: "?!", great: "!", brilliant: "!!" };

/** What each theme is called (in a title, and as a practice topic) and the principle a coach would leave you with. */
export const THEMES: Record<Theme, { noun: string; topic: string; principle: string }> = {
  "loose-piece": {
    topic: "Loose pieces",
    noun: "Loose pieces",
    principle: "Before each move, count your undefended pieces. Loose pieces are what forks and double attacks feed on.",
  },
  fork: {
    topic: "Forks",
    noun: "A fork",
    principle: "Before you move, check the squares an enemy knight or queen can reach next. If two of your pieces share one of them, move one first.",
  },
  pin: {
    topic: "Pins",
    noun: "A pin",
    principle: "Don't leave a piece in front of your king or queen on an open line. If it's pinned, break the pin before it costs material.",
  },
  skewer: {
    topic: "Skewers",
    noun: "A skewer",
    principle: "Keep your king and queen off lines an enemy rook, bishop or queen can reach, especially with another valuable piece behind them.",
  },
  "back-rank": {
    topic: "Back-rank mates",
    noun: "The back rank",
    principle: "Give your king an escape square with a pawn move like h3 before your back rank gets crowded.",
  },
  "king-attack": {
    topic: "King attacks",
    noun: "An attack on your king",
    principle: "When enemy pieces gather near your king, look at their checks and captures first, and defend before going after material.",
  },
  "missed-tactic": {
    topic: "Spotting tactics",
    noun: "Missed tactics",
    principle: "On every move, look at checks, captures and threats first. Your opponent's last move may have left something hanging.",
  },
  "bad-trade": {
    topic: "Trades and captures",
    noun: "Losing trades",
    principle: "Before you take on a square or put a piece there, count attackers and defenders. It only works when you have enough of them.",
  },
  "king-safety": {
    topic: "King safety",
    noun: "A weakened king",
    principle: "Keep the pawns in front of your castled king. Each pawn push there leaves holes that don't come back.",
  },
  pawns: {
    topic: "Pawns",
    noun: "Pawn weaknesses",
    principle: "Pawns can't move back. Before a pawn move, ask what weakness it leaves and whose passed pawn it creates.",
  },
  activity: {
    topic: "Active pieces",
    noun: "Passive pieces",
    principle: "Put your pieces where they have the most squares: knights on outposts, rooks on open files. A passive piece plays like a piece down.",
  },
  development: {
    topic: "Opening development",
    noun: "Slow development",
    principle: "In the opening, bring out your knights and bishops and castle before going after pawns.",
  },
  "endgame-king": {
    topic: "King endgames",
    noun: "A passive king in the endgame",
    principle: "In the endgame the king is a fighting piece. Bring it to the centre early.",
  },
  prophylaxis: {
    topic: "Defence",
    noun: "Your opponent's plans",
    principle: "Before each quiet move, ask what your opponent wants to do next, and stop that first.",
  },
};

const BAD: MoveClass[] = ["blunder", "mistake", "inaccuracy"];

/** "42…Bxd5", "43.Nb5+" (one numbering for lessons and traps). */
export const moveLabel = plyLabel;

const moveNo = (ply: number) => Math.ceil(ply / 2);
/** How far into a game its first move is: 0, unless it started from a position in a lesson or puzzle. */
const startPly = (evals: PositionEval[]) => (evals[0] ? pliesBefore(evals[0].fen) : 0);

/** Chess-book evaluation symbol for a White-POV score. */
export function evalSymbol(e: Pick<PositionEval, "cp" | "mate">) {
  if (e.mate !== undefined) return e.mate > 0 ? "+−" : e.mate < 0 ? "−+" : "=";
  const cp = e.cp ?? 0;
  const a = Math.abs(cp);
  if (a <= 35) return "=";
  if (a <= 90) return cp > 0 ? "⩲" : "⩱";
  if (a <= 200) return cp > 0 ? "±" : "∓";
  return cp > 0 ? "+−" : "−+";
}

/** The engine's line from a position in book notation: "42…Kb8 43.Nxb6 Kc7". */
export function bookLine(fen: string, pv: string[], max = 5) {
  const moves = playLine(fen, pv, max);
  return moves
    .map((m, i) => {
      const n = Number(m.before.split(" ")[5]);
      return m.color === "w" ? `${n}.${m.san}` : i === 0 ? `${n}…${m.san}` : m.san;
    })
    .join(" ");
}

function stateWord(win: number) {
  if (win >= 90) return "winning";
  if (win >= 65) return "better";
  if (win > 35) return "about equal";
  if (win > 10) return "worse";
  return "losing";
}

function resultFor(result: string, side: Side): Lesson["result"] {
  if (result === "1/2-1/2") return "drew";
  if (result === "1-0") return side === "w" ? "won" : "lost";
  if (result === "0-1") return side === "b" ? "won" : "lost";
  return "unfinished";
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function materialLine(fen: string, side: Side) {
  const diff = features(fen, side).material - features(fen, side === "w" ? "b" : "w").material;
  if (diff === 0) return "level on material";
  return diff > 0 ? `with you ${plural(diff, "pawn")} up in material` : `with you ${plural(-diff, "pawn")} down in material`;
}

/** Consecutive runs of moves in the same phase. */
function phases(moves: MoveReview[]) {
  const runs: MoveReview[][] = [];
  for (const m of moves) {
    const last = runs.at(-1);
    if (last && last[0].phase === m.phase) last.push(m);
    else runs.push([m]);
  }
  return runs;
}

function pickTurningPoints(mine: MoveReview[], moves: MoveReview[], evals: PositionEval[], max = 3) {
  // A turning point changes the game: a big loss while the game was still open. Losses in a position
  // that was already lost, or that stays winning, count for less.
  const score = (m: MoveReview) => m.loss * (m.winBefore >= 15 && m.winAfter <= 92 ? 1 : 0.3);
  // A slip while you stay clearly winning, or were already clearly losing, didn't turn anything: it
  // isn't a moment to replay. Unless they let you off: then it could have ended the game.
  const letOff = (m: MoveReview) => {
    const reply = moves[m.ply]; // the opponent's move right after
    return !!reply && (reply.cls === "mistake" || reply.cls === "blunder");
  };
  const turned = (m: MoveReview) => !(m.winBefore >= 75 && m.winAfter >= 70) && (m.winBefore >= 20 || letOff(m));
  let pool = mine.filter((m) => (m.cls === "blunder" || m.cls === "mistake") && m.loss >= 10 && turned(m));
  if (!pool.length) pool = mine.filter((m) => m.cls === "inaccuracy" && m.loss >= 5 && turned(m));
  // Two moves in a row with the same better move are one idea missed twice: teach it once.
  const picked: MoveReview[] = [];
  for (const m of [...pool].sort((a, b) => score(b) - score(a))) {
    if (picked.length === max) break;
    const same = picked.some((p) => Math.abs(p.ply - m.ply) <= 4 && evals[p.ply - 1].best === evals[m.ply - 1].best);
    if (!same) picked.push(m);
  }
  return picked.sort((a, b) => a.ply - b.ply);
}

function turningPoint(m: MoveReview, evals: PositionEval[], kind: TurningPoint["kind"]): TurningPoint {
  const before = evals[m.ply - 1];
  const after = evals[m.ply];
  const fen = before.fen;
  const answerUci = kind === "mistake" ? before.best : m.uci;
  const answerMove = answerUci ? playLine(fen, [answerUci], 1)[0] : undefined;
  const label = moveLabel(pliesBefore(fen) + 1, m.san);
  const mark = MARK[m.cls] ?? "";
  return {
    kind,
    ply: m.ply,
    label,
    mark,
    cls: m.cls,
    phase: m.phase,
    fen,
    played: { san: m.san, uci: m.uci },
    answer: answerMove
      ? { san: answerMove.san, uci: answerMove.lan, piece: NAME[answerMove.piece], from: answerMove.from, to: answerMove.to, fenAfter: answerMove.after }
      : undefined,
    note: `${label}${mark} ${m.explanation ?? ""}`.trim(),
    line: before.pv.length ? bookLine(fen, before.pv) : undefined,
    symbolBefore: evalSymbol(before),
    symbolAfter: evalSymbol(after),
    winBefore: m.winBefore,
    winAfter: m.winAfter,
    theme: m.theme,
  };
}

/** The best move of the game: a brilliant one, or the one the next best was furthest behind. */
function bestMove(highlights: MoveReview[], evals: PositionEval[]): TurningPoint | undefined {
  const gap = (m: MoveReview) => {
    const e = evals[m.ply - 1];
    return (m.cls === "brilliant" ? 100 : 0) + (e.second ? forSide(e, m.color) - forSide(e.second, m.color) : 0);
  };
  const top = [...highlights].sort((a, b) => gap(b) - gap(a))[0];
  const point = top && turningPoint(top, evals, "highlight");
  return point?.answer ? point : undefined;
}

const isHighlight = (m: MoveReview) => m.cls === "brilliant" || m.cls === "great";

/** Your best move of a game, without building its lesson. */
export const bestMoveOf = ({ moves, evals }: Pick<Review, "moves" | "evals">, side: Side) => bestMove(moves.filter((m) => m.color === side && isHighlight(m)), evals);

function chapterText(run: MoveReview[], side: Side, review: Review, tps: TurningPoint[], isLast: boolean, structure?: Lesson["plans"]["structure"]) {
  const { evals } = review;
  const at = startPly(evals);
  const first = run[0];
  const last = run.at(-1)!;
  const mine = run.filter((m) => m.color === side);
  const startWin = forSide(evals[first.ply - 1], side);
  const endWin = forSide(evals[last.ply], side);
  const parts: string[] = [];
  const tp = tps.filter((t) => t.ply >= first.ply && t.ply <= last.ply);
  const best = mine.find((m) => m.cls === "brilliant") ?? mine.find((m) => m.cls === "great");
  const worst = [...mine].filter((m) => BAD.includes(m.cls)).sort((a, b) => b.loss - a.loss)[0];

  if (first.phase === "opening") {
    if (review.opening) parts.push(`${review.opening.name} (${review.opening.eco}).`);
    if (review.bookPlies) parts.push(`You followed known theory for ${plural(Math.ceil(review.bookPlies / 2), "move")}.`);
    const f = features(evals[last.ply].fen, side);
    if (f.castled && f.undeveloped === 0) parts.push(`By move ${moveNo(at + last.ply)} you had castled and developed your pieces.`);
    else {
      const gaps = [!f.castled && "your king hadn't castled", f.undeveloped > 0 && `${plural(f.undeveloped, "minor piece")} ${f.undeveloped === 1 ? "was" : "were"} still at home`].filter(Boolean);
      if (gaps.length) parts.push(`By move ${moveNo(at + last.ply)}, ${gaps.join(" and ")}.`);
    }
    parts.push(`You came out of the opening ${stateWord(endWin)}.`);
  } else if (first.phase === "middlegame") {
    const went = `You went into the middlegame ${stateWord(startWin)}`;
    parts.push(isLast ? `${went}, and the game was decided there.` : `${went} and came out ${stateWord(endWin)}.`);
    if (structure) parts.push(`From move ${structure.fromMove} the pawns formed ${structure.phrase}.`);
  } else {
    parts.push(`The endgame started ${materialLine(evals[first.ply - 1].fen, side)}.`);
    if (!isLast) parts.push(`You left it ${stateWord(endWin)}.`);
  }

  if (tp.length) parts.push(`${tp.length === 1 ? "It turned on" : "It turned on these moves:"} ${tp.map((t) => `${t.label}${t.mark}`).join(", ")}.`);
  else if (worst && worst.loss >= 5) parts.push(`Your slip: ${moveLabel(at + worst.ply, worst.san)}${MARK[worst.cls] ?? ""}.`);
  if (best) parts.push(`Your best moment: ${moveLabel(at + best.ply, best.san)}${MARK[best.cls]}.`);
  return parts.join(" ");
}

/** Your mistakes that changed the game, up to `max`, in the order they came: more than a lesson keeps, to choose from. */
export function mistakeMoments(review: Pick<Review, "moves" | "evals">, side: Side, max: number): TurningPoint[] {
  const { moves, evals } = review;
  const mine = moves.filter((m) => m.color === side && m.cls !== "book");
  return pickTurningPoints(mine, moves, evals, max)
    .map((m) => turningPoint(m, evals, "mistake"))
    .filter((t) => !!t.answer);
}

/** A lesson for `side` from a finished review. `result` is the PGN result ("1-0", "0-1", "1/2-1/2", "*"). */
export function buildLesson(review: Review, side: Side, result: string): Lesson {
  const { moves, evals } = review;
  const mine = moves.filter((m) => m.color === side && m.cls !== "book");
  const res = resultFor(result, side);

  const bad = pickTurningPoints(mine, moves, evals);
  // A puzzle needs an answer to check against; skip any position the engine gave no playable move for.
  const solvable = (t: TurningPoint) => !!t.answer;
  let turningPoints = bad.map((m) => turningPoint(m, evals, "mistake")).filter(solvable);
  const highlights = mine.filter(isHighlight);
  const best = bestMove(highlights, evals);
  if (!turningPoints.length) turningPoints = highlights.map((m) => turningPoint(m, evals, "highlight")).filter(solvable).slice(0, 3);

  const plans = plansFor(review, side);
  const runs = phases(moves);
  const chapters: Chapter[] = runs.map((run, i) => {
    const last = run.at(-1)!;
    return {
      phase: run[0].phase,
      fromMove: moveNo(startPly(evals) + run[0].ply),
      toMove: moveNo(startPly(evals) + last.ply),
      symbol: evalSymbol(evals[last.ply]),
      text: chapterText(run, side, review, turningPoints.filter((t) => t.kind === "mistake"), i === runs.length - 1, plans.structure),
    };
  });
  if (chapters.length && res !== "unfinished") {
    const end = { won: "You won.", lost: "You lost.", drew: "It ended in a draw." }[res];
    chapters[chapters.length - 1].text += ` ${end}`;
  }

  // The takeaway: the theme behind most of the lost winning chances.
  // Reviews saved before themes existed have none: count those under the general habit.
  const flagged = mine.filter((m) => BAD.includes(m.cls));
  const themeOf = (m: MoveReview): Theme => m.theme ?? "prophylaxis";
  const weight = new Map<Theme, number>();
  for (const m of flagged) weight.set(themeOf(m), (weight.get(themeOf(m)) ?? 0) + m.loss);
  const top = [...weight].sort((a, b) => b[1] - a[1])[0]?.[0];
  const serious = flagged.filter((m) => m.cls !== "inaccuracy");
  const wasWinning = mine.some((m) => m.winBefore >= 80);

  let title: string;
  let takeaway: Lesson["takeaway"];
  if (!top) {
    title = "A clean game";
    takeaway = {
      theme: "clean",
      heading: "Keep doing this",
      principle: turningPoints.length
        ? "No mistakes worth a lesson. Replay your best moments and remember how you found them."
        : "No mistakes worth a lesson. Play the next one the same way.",
      count: 0,
      total: 0,
    };
  } else {
    const { noun, principle } = THEMES[top];
    if (res === "lost") title = wasWinning ? `${noun} cost you a winning position` : `${noun} decided this game`;
    else if (res === "drew" && wasWinning) title = `${noun} cost you the win`;
    else title = `${noun}: the one thing to fix`;
    const count = flagged.filter((m) => themeOf(m) === top).length;
    takeaway = { theme: top, heading: noun, principle, count, total: flagged.length };
  }

  const subtitle = [
    review.opening ? `${review.opening.eco} ${review.opening.name}` : undefined,
    plural(serious.length, "mistake"),
    turningPoints.length ? `${plural(turningPoints.length, "moment")} to replay` : undefined,
  ]
    .filter(Boolean)
    .join(" · ");

  const slips = flagged.map((m) => ({ ply: m.ply, theme: themeOf(m), loss: m.loss }));
  const trap = trapFor(review, side);
  return { side, result: res, title, subtitle, chapters, turningPoints, ...(best && { best }), takeaway, slips, plans, ...(trap && { trap }) };
}

/**
 * The plans behind the game: the opening's (when we know it) and the pawn structure's, taken from the
 * structure that held longest between the end of the book moves and the endgame.
 */
export function plansFor(review: Pick<Review, "opening" | "bookPlies" | "moves" | "evals">, side: Side): Lesson["plans"] {
  const plans: Lesson["plans"] = {};
  const o = openingPlan(review.opening?.name);
  if (o) plans.opening = { id: o.id, name: o.name, idea: o.idea, plan: planOf(o, side) };

  const start = review.bookPlies ?? 0;
  const endgame = review.moves.find((m) => m.phase === "endgame")?.ply ?? review.evals.length;
  const fens = review.evals.slice(start, endgame).map((e) => e.fen);
  const found = mainStructure(fens);
  if (found) {
    const s = getStructure(found.id)!;
    plans.structure = {
      id: s.id,
      name: s.name,
      phrase: s.phrase,
      fromMove: Math.max(1, moveNo(startPly(review.evals) + start + found.from)),
      yours: found.owner === "both" ? null : found.owner === side,
      plan: planFor(found, side),
    };
  }
  return plans;
}

/** The first known opening trap the game followed, told from `side`'s point of view. */
export function trapFor(review: Pick<Review, "moves" | "evals">, side: Side): LessonTrap | undefined {
  const hit = findTraps(
    review.evals.map((e) => e.fen),
    review.moves.map((m) => m.uci),
  )[0];
  if (!hit) return undefined;
  const { trap, ply, punished } = hit;
  const mistake = moveLabel(ply, review.moves[ply - 1].san);
  const punish = moveLabel(ply + 1, punished ? review.moves[ply].san : trapLine(trap).punish[0].san);
  const role = hit.victim === side ? "victim" : "trapper";
  const fell = `You fell into the ${trap.name} at move ${moveNo(ply)} with ${mistake}`;
  const text =
    role === "victim"
      ? punished === undefined
        ? `${fell}. The game stopped there; the punish was ${punish}.`
        : punished
          ? `${fell}, and ${punish} punished it.`
          : `${fell}, but your opponent missed ${punish}.`
      : punished === undefined
        ? `Your opponent fell into the ${trap.name} with ${mistake}. The game stopped there; the punish was ${punish}.`
        : punished
          ? `You sprang the ${trap.name}: your opponent took the bait with ${mistake} and you found ${punish}.`
          : `Your opponent fell into the ${trap.name} with ${mistake}, but you missed ${punish}.`;
  return { id: trap.id, name: trap.name, ply, role, punished, text };
}
