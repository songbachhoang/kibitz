import { Chess, type Move, type PieceSymbol } from "chess.js";
import type { Engine } from "./uci";
import { cachedEval, type EvalCache } from "./eval-cache";
import { bookPrefix } from "./openings";
import { parseGame } from "./pgn";
import { compareFor, joinReasons, type Theme } from "./positional";
import { bestCapture, describeMotif, isBackRankMate, isDefended, motifOf, NAME, passTurn, VALUE } from "./tactics";
import type { MoveClass, MoveReview, PositionEval, Review, Side } from "./types";
const MATE_CP = 100000;

/** White's winning chances in %, from a centipawn or mate score (Lichess's published curve). */
export function winPct(e: Pick<PositionEval, "cp" | "mate">): number {
  if (e.mate !== undefined) return e.mate > 0 ? 100 : e.mate < 0 ? 0 : 50;
  const cp = Math.max(-MATE_CP, Math.min(MATE_CP, e.cp ?? 0));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}

export function moveAccuracy(loss: number) {
  return Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));
}

export function classify(loss: number, isBest: boolean): MoveClass {
  if (isBest && loss < 2) return "best";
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

function material(fen: string, side: Side) {
  const placement = fen.split(" ")[0];
  let total = 0;
  for (const ch of placement) {
    const lower = ch.toLowerCase() as PieceSymbol;
    if (!(lower in VALUE)) continue;
    const isWhite = ch !== lower;
    total += (isWhite === (side === "w") ? 1 : -1) * VALUE[lower];
  }
  return total;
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

/**
 * `side`'s material change across a line. A line can stop in the middle of a trade (a capture whose
 * recapture is past its end, or the recapture itself), so it takes the more cautious of the last two
 * points: the smaller gain when claiming a win, the smaller loss when claiming a loss.
 */
function lineSwing(fen: string, line: Move[], side: Side, claim: "gain" | "loss") {
  const at = (n: number) => material(n ? line[n - 1].after : fen, side) - material(fen, side);
  let end = line.length;
  if (end >= 2 && line[end - 1].captured) {
    const [a, b] = [at(end), at(end - 1)];
    if (claim === "gain" ? b < a : b > a) end--;
  }
  return { swing: at(end), moves: line.slice(0, end) };
}

/** The most valuable piece `byColor` takes in the line and keeps (not taken straight back). */
function biggestCapture(moves: Move[], byColor: Side) {
  return moves
    .filter((m, i) => m.color === byColor && m.captured && !(moves[i + 1]?.captured && moves[i + 1].to === m.to))
    .sort((a, b) => VALUE[b.captured!] - VALUE[a.captured!])[0];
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

/** The line in SAN with move numbers, up to and including the move that wins the piece. */
function lineUpTo(moves: Move[], last: Move) {
  return moves
    .slice(0, moves.indexOf(last) + 1)
    .map((m, i) => {
      const n = Number(m.before.split(" ")[5]);
      return m.color === "w" ? `${n}.${m.san}` : i === 0 ? `${n}…${m.san}` : m.san;
    })
    .join(" ");
}

function article(piece: PieceSymbol) {
  return `your ${NAME[piece]}`;
}

export type Explanation = { text: string; theme: Theme };

/** Plain-language reason for an inaccuracy, mistake or blunder, built from the engine's lines, and the lesson theme it belongs to. */
export function explainMove(move: Move, before: PositionEval, after: PositionEval, winBefore: number, winAfter: number): Explanation {
  const me = move.color;
  const them: Side = me === "w" ? "b" : "w";
  const best = before.best ? playLine(before.fen, [before.best], 1)[0] : undefined;
  const bestLine = playLine(before.fen, before.pv, 10);
  const replyLine = playLine(after.fen, after.pv, 10);
  const reply = replyLine[0];
  const bestText = best && best.san !== move.san ? ` ${best.san} was better: it ${describe(best)}.` : "";
  const sign = me === "w" ? 1 : -1;

  // 1. Walking into mate.
  if (after.mate !== undefined && Math.sign(after.mate) === -sign && reply) {
    const n = Math.abs(after.mate);
    const backRank = isBackRankMate(replyLine);
    return { text: `This allows ${backRank ? "a back-rank mate" : "mate"} in ${n}, starting with ${reply.san}.${bestText}`, theme: backRank ? "back-rank" : "king-attack" };
  }
  // 2. Missing a forced mate.
  if (before.mate !== undefined && Math.sign(before.mate) === sign && best && (after.mate === undefined || Math.sign(after.mate) !== sign)) {
    const backRank = isBackRankMate(bestLine);
    return { text: `You had a forced ${backRank ? "back-rank mate" : "mate"} in ${Math.abs(before.mate)}, starting with ${best.san}.`, theme: backRank ? "back-rank" : "missed-tactic" };
  }
  // 3. Losing material to the reply.
  const lost = lineSwing(after.fen, replyLine, me, "loss");
  const baseline = material(before.fen, me) - material(after.fen, me); // what this move itself won (negative = gained)
  const net = lost.swing - baseline;
  if (reply && net <= -2) {
    const cap = biggestCapture(lost.moves, them);
    const motif = motifOf(reply);
    if (motif) {
      const wins = cap ? `, and you lose ${article(cap.captured!)}` : "";
      return { text: `After ${reply.san}, the ${NAME[reply.piece]} ${describeMotif(motif, "your")}${wins}.${bestText}`, theme: motif.kind };
    }
    if (reply.captured && reply.to === move.to) {
      if (!move.captured && !isDefended(after.fen, move.to))
        return { text: `This leaves ${article(move.piece)} on ${move.to} undefended: ${reply.san} takes it.${bestText}`, theme: "loose-piece" };
      const why = move.captured ? `Taking on ${move.to} looked free, but` : "After this,";
      return { text: `${why} ${reply.san} wins ${article(reply.captured)} on ${move.to}.${bestText}`, theme: "bad-trade" };
    }
    if (reply.captured && !isDefended(after.fen, reply.to))
      return { text: `After this, ${article(reply.captured)} on ${reply.to} is undefended, and ${reply.san} takes it.${bestText}`, theme: "loose-piece" };
    if (cap) {
      const loose = !isDefended(after.fen, cap.to);
      return {
        text: `After ${reply.san}, you lose ${article(cap.captured!)}${cap === reply ? "" : ` (${lineUpTo(lost.moves, cap)})`}.${bestText}`,
        theme: loose ? "loose-piece" : "bad-trade",
      };
    }
    return { text: `After ${reply.san}, you come out about ${Math.abs(Math.round(net))} pawns down.${bestText}`, theme: "bad-trade" };
  }
  // 4. Missing a material win.
  const gain = lineSwing(before.fen, bestLine, me, "gain");
  if (best && gain.swing >= 2) {
    const cap = biggestCapture(gain.moves, me);
    const motif = motifOf(best);
    if (motif) return { text: `You missed ${best.san}, which ${describeMotif(motif, "the")}${cap ? ` and wins the ${NAME[cap.captured!]}` : ""}.`, theme: "missed-tactic" };
    return {
      text: `You missed ${best.san}, which wins ${cap ? `the ${NAME[cap.captured!]}` : "material"}${cap && cap !== gain.moves[0] ? ` (${lineUpTo(gain.moves, cap)})` : ""}.`,
      theme: "missed-tactic",
    };
  }
  // 5. Positional: say how much it cost, and why the engine's move is better in ideas, not numbers.
  const swing = `Your winning chances drop from ${Math.round(winBefore)}% to ${Math.round(winAfter)}%.`;
  if (best && best.san !== move.san) {
    const bad = reply?.after ?? after.fen;
    const good = (bestLine[0]?.lan === best.lan ? bestLine[1]?.after : undefined) ?? best.after;
    const reasons = compareFor(bad, good, me, { opening: Number(move.before.split(" ")[5]) <= 12 });
    if (reasons.length) {
      const top = reasons.slice(0, 2).filter((r, i) => i === 0 || r.weight >= 1.5);
      return { text: `${swing} ${best.san} was better: it ${joinReasons(top.map((r) => r.text))}.`, theme: top[0].theme };
    }
  }
  return { text: `${swing}${reply ? ` Your opponent's best reply is ${reply.san}.` : ""}${bestText}`, theme: "prophylaxis" };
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

export function buildMoves(moves: Move[], evals: PositionEval[], bookPlies = 0): MoveReview[] {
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
    const why = flagged ? explainMove(m, before, after, winBefore, winAfter) : undefined;
    return {
      ply: i + 1,
      san: m.san,
      uci: m.lan,
      color: m.color,
      cls,
      winBefore,
      winAfter,
      loss: cls === "book" ? 0 : loss,
      accuracy: cls === "book" ? 100 : moveAccuracy(loss),
      bestSan: uciToSan(before.fen, before.best),
      explanation: why ? why.text : positiveNote(cls, m, before, winBefore),
      theme: why?.theme,
      phase: phaseOf(before.fen, i + 1),
    };
  });
}

function sideAccuracy(moves: MoveReview[], side: Side): number | null {
  const xs = moves.filter((m) => m.color === side).map((m) => m.accuracy);
  return xs.length ? Math.round(mean(xs)) : null;
}

function mean(xs: number[]) {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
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
};

const BOOK_DEPTH = 10; // opening theory only needs a rough score for the graph
const RECHECK: MoveClass[] = ["blunder", "mistake", "brilliant", "great", "inaccuracy"];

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
    if (plies.size) reviewed = buildMoves(moves, evals, book.plies);
  }

  return {
    depth,
    recheckDepth: recheckDepth && recheckDepth > depth ? recheckDepth : undefined,
    bookPlies: book.plies,
    opening: book.opening,
    evals,
    moves: reviewed,
    accuracy: {
      w: sideAccuracy(reviewed, "w"),
      b: sideAccuracy(reviewed, "b"),
    },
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
