import { Chess, type Move, type PieceSymbol } from "chess.js";
import type { Engine } from "./uci";
import { cachedEval, type EvalCache } from "./eval-cache";
import { bookPrefix } from "./openings";
import { parseGame, pliesBefore } from "./pgn";
import { explainMove } from "./explain";
import { bestCapture, describeMotif, motifOf, NAME, passTurn, VALUE } from "./tactics";
import type { MoveClass, MoveReview, PositionEval, Review, Side } from "./types";
const MATE_CP = 100000;

/** White's winning chances in %, from a centipawn or mate score (Lichess's published curve). */
export function winPct(e: Pick<PositionEval, "cp" | "mate">): number {
  if (e.mate !== undefined) return e.mate > 0 ? 100 : e.mate < 0 ? 0 : 50;
  const cp = Math.max(-MATE_CP, Math.min(MATE_CP, e.cp ?? 0));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}

// ---- Accuracy: Lichess's published method (lichess.org/page/accuracy) ----------------------------

/** For accuracy, +10 is as won as it gets: slower wins from there, or missing a mate, cost nothing. */
const accuracyWin = (e: Pick<PositionEval, "cp" | "mate">) => Math.max(winPct({ cp: -1000 }), Math.min(winPct({ cp: 1000 }), winPct(e)));

/** Version of the accuracy numbers: 1 was a plain average of the moves. Older ones are counted again (`refreshAccuracy`). */
export const ACCURACY_VERSION = 2;

/** One move's accuracy (0..100) from the evals around it. The extra point allows for the engine's own noise. */
export function moveAccuracy(before: PositionEval, after: PositionEval, color: Side) {
  const loss = (accuracyWin(before) - accuracyWin(after)) * (color === "w" ? 1 : -1);
  return loss <= 0 ? 100 : Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.043544 * loss) - 3.1669 + 1));
}

/**
 * Each side's accuracy for the game: halfway between two averages of its moves. The first counts a move
 * more when the game was swinging around it (the spread of winning chances over the moves before and at
 * it), so holding a won game for 30 moves doesn't hide the moment that mattered. The second, a harmonic
 * mean, lets one terrible move pull the number down. `evals` has one more entry than `moves`.
 */
export function gameAccuracy(moves: Pick<MoveReview, "color" | "accuracy">[], evals: PositionEval[]): Review["accuracy"] {
  const wins = evals.map(accuracyWin);
  const size = Math.max(2, Math.min(8, Math.floor(moves.length / 10)));
  // The first few moves share the opening window; after that the window ends on the move's result.
  const weights = moves.map((_, i) => {
    const start = Math.max(0, i + 2 - size);
    return Math.max(0.5, Math.min(12, spread(wins.slice(start, start + size))));
  });
  const side = (color: Side) => {
    const mine = moves.flatMap((m, i) => (m.color === color ? [{ accuracy: m.accuracy, weight: weights[i] }] : []));
    if (!mine.length) return null;
    const weighted = sum(mine.map((m) => m.accuracy * m.weight)) / sum(mine.map((m) => m.weight));
    const harmonic = mine.length / sum(mine.map((m) => 1 / Math.max(1, m.accuracy)));
    return Math.round((weighted + harmonic) / 2);
  };
  return { w: side("w"), b: side("b") };
}

/** A book move, or the engine's own: never at fault, whatever the score did between searches (see classify). */
const faultless = (cls: MoveClass, uci: string, before: PositionEval) => cls === "book" || cls === "best" || cls === "great" || before.best === uci;

/** A saved review with accuracy from an older version gets it counted again from its evals: no engine, and quick. */
export function refreshAccuracy(review: Review): Review {
  if ((review.accuracyVersion ?? 1) >= ACCURACY_VERSION) return review;
  const { evals } = review;
  const moves = review.moves.map((m, i) => ({ ...m, accuracy: faultless(m.cls, m.uci, evals[i]) ? 100 : moveAccuracy(evals[i], evals[i + 1], m.color) }));
  return { ...review, moves, accuracy: gameAccuracy(moves, evals), accuracyVersion: ACCURACY_VERSION };
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Standard deviation. */
function spread(xs: number[]) {
  const mean = sum(xs) / xs.length;
  return Math.sqrt(sum(xs.map((x) => (x - mean) ** 2)) / xs.length);
}

export function classify(loss: number, isBest: boolean): MoveClass {
  // The engine's own choice is never a mistake: a dip in its score there is the search changing its
  // mind between depths, not something the move did wrong.
  if (isBest) return "best";
  if (loss < 2) return "excellent";
  if (loss < 5) return "good";
  if (loss < 10) return "inaccuracy";
  if (loss < 20) return "mistake";
  return "blunder";
}

export const CLASS_LABEL: Record<MoveClass, string> = {
  book: "Book",
  brilliant: "Brilliant",
  great: "Great",
  best: "Best",
  excellent: "Excellent",
  good: "Good",
  inaccuracy: "Inaccuracy",
  mistake: "Mistake",
  blunder: "Blunder",
};

export function formatEval(e?: Pick<PositionEval, "cp" | "mate">) {
  if (!e) return "";
  if (e.mate !== undefined) return e.mate === 0 ? "#" : `M${Math.abs(e.mate)}`;
  if (e.cp !== undefined && Math.abs(e.cp) >= MATE_CP) return "#";
  const v = (e.cp ?? 0) / 100;
  return (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1);
}

function phaseOf(fen: string, ply: number): MoveReview["phase"] {
  const placement = fen.split(" ")[0];
  let pieces = 0;
  for (const ch of placement.toLowerCase()) if ("nbrq".includes(ch)) pieces += VALUE[ch as PieceSymbol];
  if (pieces <= 20) return "endgame";
  return ply <= 20 ? "opening" : "middlegame";
}

/** Plays UCI moves from a FEN. Stops quietly at the first illegal move. */
export function playLine(fen: string, uci: string[], max = 10): Move[] {
  const c = new Chess(fen);
  const out: Move[] = [];
  for (const u of uci.slice(0, max)) {
    try {
      out.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }));
    } catch {
      break;
    }
  }
  return out;
}

export function uciToSan(fen: string, uci?: string) {
  if (!uci) return undefined;
  return playLine(fen, [uci], 1)[0]?.san;
}

function describe(m: Move) {
  if (m.san.includes("#")) return "delivers mate";
  const motif = motifOf(m);
  if (m.captured) {
    const take = `takes the ${NAME[m.captured]} on ${m.to}${m.san.includes("+") ? " with check" : ""}`;
    return motif ? `${take} and ${describeMotif(motif, "the")}` : take;
  }
  if (motif) return describeMotif(motif, "the");
  if (new Chess(m.before).inCheck()) return m.piece === "k" ? "steps out of check to a safe square" : "blocks the check";
  if (m.isKingsideCastle() || m.isQueensideCastle()) return "castles your king to safety";
  if (m.isPromotion()) return "promotes the pawn";
  if (m.san.includes("+")) return "gives check and keeps the initiative";
  const backRank = m.color === "w" ? "1" : "8";
  if ((m.piece === "n" || m.piece === "b") && m.from[1] === backRank) return `develops your ${NAME[m.piece]}`;
  if (m.piece === "p") return `pushes the pawn to ${m.to}`;
  return `puts your ${NAME[m.piece]} on ${m.to}`;
}

function toWhite(fen: string, line?: { cp?: number; mate?: number }) {
  const s = fen.split(" ")[1] === "w" ? 1 : -1;
  return { cp: line?.cp !== undefined ? line.cp * s : undefined, mate: line?.mate !== undefined ? line.mate * s : undefined };
}

export async function evaluatePosition(engine: Engine, fen: string, depth: number, moveTimeMs?: number): Promise<PositionEval> {
  const c = new Chess(fen);
  if (c.isCheckmate()) return { fen, cp: c.turn() === "w" ? -MATE_CP : MATE_CP, pv: [], depth };
  if (c.isDraw() || c.isStalemate()) return { fen, cp: 0, pv: [], depth };
  const r = await engine.analyse(fen, depth, moveTimeMs);
  const [l1, l2] = r.lines;
  return {
    fen,
    ...toWhite(fen, l1),
    best: r.best ?? l1?.pv[0],
    pv: l1?.pv ?? [],
    second: l2 ? { ...toWhite(fen, l2), move: l2.pv[0] } : undefined,
    depth,
  };
}

/** Mover's winning chances (%) for a White-POV score, from the side `color`. */
export const forSide = (e: Pick<PositionEval, "cp" | "mate">, color: Side) => (color === "w" ? winPct(e) : 100 - winPct(e));

/**
 * "Great": the engine's move when every other move is much worse (the second-best line loses at
 * least 10 win-% points), at a moment that matters (the mover isn't lost after it), and not an
 * obvious recapture.
 */
function isGreat(m: Move, prev: Move | undefined, before: PositionEval, winAfter: number) {
  if (!before.second || winAfter < 30 || m.san.includes("#")) return false; // mate in one is just "Best"
  if (prev?.captured && m.captured && prev.to === m.to) return false;
  return forSide(before, m.color) - forSide(before.second, m.color) >= 10;
}

/**
 * "Brilliant": a sound sacrifice. The move is the engine's (or as good), the mover is still at least
 * equal after it, and it leaves material the opponent can take that wasn't on offer before — net of
 * anything the move itself captured.
 */
function isBrilliant(m: Move, winAfter: number) {
  if (winAfter < 50 || m.isPromotion()) return false;
  const passed = passTurn(m.before);
  if (!passed) return false; // the mover was in check: the move was forced, not a sacrifice
  const offered = bestCapture(m.after).gain - (m.captured ? VALUE[m.captured] : 0);
  return offered >= 2 && offered >= bestCapture(passed).gain + 2;
}

function positiveNote(cls: MoveClass, m: Move, before: PositionEval, winBefore: number) {
  if (cls === "brilliant") {
    const given = bestCapture(m.after).move;
    return `A sacrifice${given ? `: it offers ${given.captured ? `your ${NAME[given.captured]}` : "material"}` : ""}, and it's the engine's choice. ${describeUci(m.before, m.lan)}`;
  }
  if (cls === "great") {
    const alt = uciToSan(before.fen, before.second?.move);
    const altWin = before.second ? Math.round(forSide(before.second, m.color)) : 0;
    return `The only good move here.${alt ? ` The next best, ${alt}, drops your chances from ${Math.round(winBefore)}% to ${altWin}%.` : ""}`;
  }
  return undefined;
}

/** Version of the move notes. A saved review with an older one gets its notes rebuilt from its evals. */
export const NOTES_VERSION = 2;

/**
 * Labels and notes for every move, from the evals of the positions around it. `threats` holds, per
 * ply, the engine's view of the position before that move with the other side to move (what they
 * were threatening); notes use it when it's there.
 */
export function buildMoves(moves: Move[], evals: PositionEval[], bookPlies = 0, threats: Record<number, PositionEval> = {}): MoveReview[] {
  return moves.map((m, i) => {
    const before = evals[i];
    const after = evals[i + 1];
    const winBefore = forSide(before, m.color);
    const winAfter = forSide(after, m.color);
    const loss = Math.max(0, winBefore - winAfter);
    const isBest = before.best === m.lan || before.best === m.from + m.to + (m.promotion ?? "");
    const sign = m.color === "w" ? 1 : -1;
    const walksIntoMate = after.mate !== undefined && Math.sign(after.mate) === -sign && !(before.mate !== undefined && Math.sign(before.mate) === -sign);
    let cls: MoveClass = walksIntoMate ? "blunder" : classify(loss, isBest);
    if (i < bookPlies) cls = "book";
    else if ((cls === "best" || cls === "excellent") && isBrilliant(m, winAfter)) cls = "brilliant";
    else if (cls === "best" && isGreat(m, moves[i - 1], before, winAfter)) cls = "great";
    const flagged = cls === "inaccuracy" || cls === "mistake" || cls === "blunder";
    const why = flagged ? explainMove({ move: m, before, after, winBefore, winAfter, threat: threats[i + 1] }) : undefined;
    return {
      ply: i + 1,
      san: m.san,
      uci: m.lan,
      color: m.color,
      cls,
      winBefore,
      winAfter,
      loss: cls === "book" ? 0 : loss,
      accuracy: faultless(cls, m.lan, before) ? 100 : moveAccuracy(before, after, m.color),
      bestSan: uciToSan(before.fen, before.best),
      explanation: why ? why.text : positiveNote(cls, m, before, winBefore),
      problem: why?.problem,
      theme: why?.theme,
      phase: phaseOf(before.fen, pliesBefore(before.fen) + 1),
    };
  });
}

export type ReviewOptions = {
  /** Re-search the moves that matter (mistakes, blunders, great, brilliant) this deep. */
  recheckDepth?: number;
  /** At most this many positions in the second pass, to bound the time it adds. */
  recheckLimit?: number;
  /** Evals already searched (per position and depth) are reused instead of asking the engine. */
  cache?: EvalCache;
  /**
   * Stop each first-pass search after this long even if it hasn't reached `depth`, and each
   * second-pass search after `recheckTimeMs`: bounds a review's time on a slow device. An eval
   * is still cached under the depth asked for, as what a review on this device gives there.
   */
  moveTimeMs?: number;
  recheckTimeMs?: number;
  /** At most this many "what were they threatening?" searches, one per flagged move. */
  threatLimit?: number;
};

const BOOK_DEPTH = 10; // opening theory only needs a rough score for the graph
const RECHECK: MoveClass[] = ["blunder", "mistake", "brilliant", "great", "inaccuracy"];
const FLAGGED: MoveClass[] = ["blunder", "mistake", "inaccuracy"];

/** A saved review with notes from an older version gets them rebuilt from its evals (no engine needed). */
export function refreshNotes(review: Review, pgn: string): Review {
  if ((review.notes ?? 0) >= NOTES_VERSION) return review;
  const { moves } = parseGame(pgn);
  return { ...review, moves: buildMoves(moves, review.evals, review.bookPlies ?? 0, review.threats), notes: NOTES_VERSION };
}

export async function reviewGame(
  pgn: string,
  engine: Engine,
  depth: number,
  onProgress: (done: number, total: number, partial: PositionEval[]) => void,
  opts: ReviewOptions = {},
): Promise<Review> {
  const { moves, fens } = parseGame(pgn);
  const book = bookPrefix(fens);
  const evalAt = (fen: string, d: number, ms?: number) => cachedEval(opts.cache, fen, d, () => evaluatePosition(engine, fen, d, ms));
  const evals: PositionEval[] = [];
  // Positions before a book move get a quick search; the one after the last book move is the
  // starting point of the first real decision, so it gets the full depth.
  for (const [i, fen] of fens.entries()) {
    evals.push(await evalAt(fen, i < book.plies ? Math.min(depth, BOOK_DEPTH) : depth, opts.moveTimeMs));
    onProgress(evals.length, fens.length, evals);
  }
  let reviewed = buildMoves(moves, evals, book.plies);

  // Second pass: search the positions around the critical moves deeper, so their labels are sharper.
  const recheckDepth = opts.recheckDepth;
  let rechecked = 0;
  if (recheckDepth && recheckDepth > depth) {
    const order = [...reviewed].filter((m) => RECHECK.includes(m.cls)).sort((a, b) => RECHECK.indexOf(a.cls) - RECHECK.indexOf(b.cls));
    const plies = new Set<number>();
    for (const m of order) {
      if (plies.size + 2 > (opts.recheckLimit ?? 24)) break;
      plies.add(m.ply - 1).add(m.ply);
    }
    const total = fens.length + plies.size;
    let done = fens.length;
    for (const i of [...plies].sort((a, b) => a - b)) {
      evals[i] = await evalAt(fens[i], recheckDepth, opts.recheckTimeMs);
      onProgress(++done, total, evals);
    }
    rechecked = plies.size;
    if (plies.size) reviewed = buildMoves(moves, evals, book.plies);
  }

  // Third pass: for each flagged move, what was the opponent threatening before it? The same
  // position with the other side to move, searched like a first-pass position. It lets a note say
  // "they were already threatening…" instead of only what happened next.
  const threats: Record<number, PositionEval> = {};
  const flagged = reviewed
    .filter((m) => FLAGGED.includes(m.cls))
    .sort((a, b) => FLAGGED.indexOf(a.cls) - FLAGGED.indexOf(b.cls))
    .slice(0, opts.threatLimit ?? 12);
  const extra = flagged.map((m) => ({ ply: m.ply, fen: passTurn(fens[m.ply - 1]) })).filter((x): x is { ply: number; fen: string } => !!x.fen);
  const base = fens.length + rechecked;
  let done = 0;
  for (const { ply, fen } of extra) {
    threats[ply] = await evalAt(fen, depth, opts.moveTimeMs);
    onProgress(base + ++done, base + extra.length, evals);
  }
  if (extra.length) reviewed = buildMoves(moves, evals, book.plies, threats);

  return {
    depth,
    recheckDepth: recheckDepth && recheckDepth > depth ? recheckDepth : undefined,
    bookPlies: book.plies,
    opening: book.opening,
    evals,
    threats,
    notes: NOTES_VERSION,
    moves: reviewed,
    accuracy: gameAccuracy(reviewed, evals),
    accuracyVersion: ACCURACY_VERSION,
    analysedAt: Date.now(),
  };
}

/** A move counts as solved if it's the engine's move or within 3 win-% points of it. */
export function acceptsMove(e: PositionEval, uci: string) {
  if (uci === e.best) return true;
  if (e.second && uci === e.second.move) {
    const side = e.fen.split(" ")[1];
    const a = winPct(e);
    const b = winPct(e.second);
    return Math.abs(side === "w" ? a - b : b - a) < 3;
  }
  return false;
}

/** "Nf3 develops your knight", for the move in UCI from this position. */
export function describeUci(fen: string, uci?: string) {
  const m = uci ? playLine(fen, [uci], 1)[0] : undefined;
  return m ? `${m.san} ${describe(m)}.` : "";
}
