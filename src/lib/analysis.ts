import { Chess, type Move, type PieceSymbol } from "chess.js";
import type { Engine } from "./engine";
import { parseGame } from "./pgn";
import type { MoveClass, MoveReview, PositionEval, Review, Side } from "./types";

const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const NAME: Record<PieceSymbol, string> = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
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

/** Mover's material change across a line, trimmed so it doesn't end in the middle of a trade. */
function lineSwing(fen: string, line: Move[], side: Side) {
  let end = line.length;
  if (end >= 2 && line[end - 1].captured) end--; // a recapture may follow past the line's end
  const last = end ? line[end - 1].after : fen;
  return { swing: material(last, side) - material(fen, side), moves: line.slice(0, end) };
}

function biggestCapture(moves: Move[], byColor: Side) {
  return moves
    .filter((m) => m.color === byColor && m.captured)
    .sort((a, b) => VALUE[b.captured!] - VALUE[a.captured!])[0];
}

function describe(m: Move) {
  if (m.san.includes("#")) return "delivers mate";
  if (m.isKingsideCastle() || m.isQueensideCastle()) return "castles your king to safety";
  if (m.captured) return `takes the ${NAME[m.captured]} on ${m.to}${m.san.includes("+") ? " with check" : ""}`;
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

/** Plain-language reason for an inaccuracy, mistake or blunder, built from the engine's lines. */
export function explain(move: Move, before: PositionEval, after: PositionEval, winBefore: number, winAfter: number) {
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
    return `This allows mate in ${n}, starting with ${reply.san}.${bestText}`;
  }
  // 2. Missing a forced mate.
  if (before.mate !== undefined && Math.sign(before.mate) === sign && best && (after.mate === undefined || Math.sign(after.mate) !== sign)) {
    return `You had a forced mate in ${Math.abs(before.mate)}, starting with ${best.san}.`;
  }
  // 3. Losing material to the reply.
  const lost = lineSwing(after.fen, replyLine, me);
  const baseline = material(before.fen, me) - material(after.fen, me); // what this move itself won (negative = gained)
  const net = lost.swing - baseline;
  if (reply && net <= -2) {
    const cap = biggestCapture(lost.moves, them);
    if (reply.captured && reply.to === move.to) {
      const why = move.captured ? `Taking on ${move.to} looked free, but` : "After this,";
      return `${why} ${reply.san} wins ${article(reply.captured)} on ${move.to}.${bestText}`;
    }
    if (cap) {
      return `After ${reply.san}, you lose ${article(cap.captured!)}${cap === reply ? "" : ` (${lineUpTo(lost.moves, cap)})`}.${bestText}`;
    }
    return `After ${reply.san}, you come out about ${Math.abs(Math.round(net))} pawns down.${bestText}`;
  }
  // 4. Missing a material win.
  const gain = lineSwing(before.fen, bestLine, me);
  if (best && gain.swing >= 2) {
    const cap = biggestCapture(gain.moves, me);
    return `You missed ${best.san}, which wins ${cap ? `the ${NAME[cap.captured!]}` : "material"}${cap && cap !== gain.moves[0] ? ` (${lineUpTo(gain.moves, cap)})` : ""}.`;
  }
  // 5. Positional: say how much it cost.
  const swing = `Your winning chances drop from ${Math.round(winBefore)}% to ${Math.round(winAfter)}%.`;
  return `${swing}${reply ? ` Your opponent's best reply is ${reply.san}.` : ""}${bestText}`;
}

function toWhite(fen: string, line?: { cp?: number; mate?: number }) {
  const s = fen.split(" ")[1] === "w" ? 1 : -1;
  return { cp: line?.cp !== undefined ? line.cp * s : undefined, mate: line?.mate !== undefined ? line.mate * s : undefined };
}

export async function evaluatePosition(engine: Engine, fen: string, depth: number): Promise<PositionEval> {
  const c = new Chess(fen);
  if (c.isCheckmate()) return { fen, cp: c.turn() === "w" ? -MATE_CP : MATE_CP, pv: [], depth };
  if (c.isDraw() || c.isStalemate()) return { fen, cp: 0, pv: [], depth };
  const r = await engine.analyse(fen, depth);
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

export function buildMoves(moves: Move[], evals: PositionEval[]): MoveReview[] {
  return moves.map((m, i) => {
    const before = evals[i];
    const after = evals[i + 1];
    const wb = winPct(before);
    const wa = winPct(after);
    const winBefore = m.color === "w" ? wb : 100 - wb;
    const winAfter = m.color === "w" ? wa : 100 - wa;
    const loss = Math.max(0, winBefore - winAfter);
    const isBest = before.best === m.lan || before.best === m.from + m.to + (m.promotion ?? "");
    const sign = m.color === "w" ? 1 : -1;
    const walksIntoMate = after.mate !== undefined && Math.sign(after.mate) === -sign && !(before.mate !== undefined && Math.sign(before.mate) === -sign);
    const cls = walksIntoMate ? "blunder" : classify(loss, isBest);
    const flagged = cls === "inaccuracy" || cls === "mistake" || cls === "blunder";
    return {
      ply: i + 1,
      san: m.san,
      uci: m.lan,
      color: m.color,
      cls,
      winBefore,
      winAfter,
      loss,
      accuracy: moveAccuracy(loss),
      bestSan: uciToSan(before.fen, before.best),
      explanation: flagged ? explain(m, before, after, winBefore, winAfter) : undefined,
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

export async function reviewGame(
  pgn: string,
  engine: Engine,
  depth: number,
  onProgress: (done: number, total: number, partial: PositionEval[]) => void,
): Promise<Review> {
  const { moves, fens } = parseGame(pgn);
  const evals: PositionEval[] = [];
  for (const fen of fens) {
    evals.push(await evaluatePosition(engine, fen, depth));
    onProgress(evals.length, fens.length, evals);
  }
  const reviewed = buildMoves(moves, evals);
  return {
    depth,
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
