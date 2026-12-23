// Small, rule-based tactic detectors used to explain moves in plain language. They look at one move
// and the position it leaves; the engine has already decided whether the move was good or bad.
import { Chess, type Move, type PieceSymbol, type Square } from "chess.js";
import { landed } from "./chess960";

export const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const NAME: Record<PieceSymbol, string> = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
type Color = "w" | "b";
const other = (c: Color): Color => (c === "w" ? "b" : "w");
/** For "worth more than": the king outranks everything. */
const rank = (p: PieceSymbol) => (p === "k" ? 100 : VALUE[p]);

/** The same position with the other side to move (a "null move"), or null if the side to move is in check. */
export function passTurn(fen: string): string | null {
  try {
    if (new Chess(fen).inCheck()) return null;
  } catch {
    return null;
  }
  const f = fen.split(" ");
  f[1] = f[1] === "w" ? "b" : "w";
  f[3] = "-";
  try {
    return new Chess(f.join(" ")).fen();
  } catch {
    return null;
  }
}

/**
 * The most material the side to move can win at once with a single capture, counting a recapture by
 * the victim: captured value, minus the capturing piece if the square is defended. A rough static
 * exchange, good enough to spot pieces left hanging or offered as a sacrifice.
 */
export function bestCapture(fen: string): { gain: number; move?: Move } {
  const c = new Chess(fen);
  let best: { gain: number; move?: Move } = { gain: 0 };
  for (const m of c.moves({ verbose: true })) {
    if (!m.captured) continue;
    c.move(m);
    const defended = c.moves({ verbose: true }).some((r) => r.to === m.to && r.captured);
    c.undo();
    const gain = VALUE[m.captured] - (defended ? VALUE[m.piece] : 0);
    if (gain > best.gain) best = { gain, move: m };
  }
  return best;
}

/** Is the piece on `square` defended by its own side? */
export function isDefended(fen: string, square: Square) {
  const c = new Chess(fen);
  const p = c.get(square);
  return p ? c.isAttacked(square, p.color) : false;
}

export type Motif =
  | { kind: "fork"; targets: { piece: PieceSymbol; square: Square }[] }
  | { kind: "pin"; pinned: { piece: PieceSymbol; square: Square }; behind: { piece: PieceSymbol; square: Square } }
  | { kind: "skewer"; front: { piece: PieceSymbol; square: Square }; behind: { piece: PieceSymbol; square: Square } };

const FILES = "abcdefgh";
const DIRS: Record<"r" | "b", [number, number][]> = {
  r: [[1, 0], [-1, 0], [0, 1], [0, -1]],
  b: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
};

/** The tactic a move sets up with the piece it moved: a fork, a pin or a skewer. */
export function motifOf(move: Move): Motif | null {
  const c = new Chess(move.after);
  const me = move.color as Color;
  const them = other(me);
  const to = landed(move);
  const piece = (move.promotion ?? move.piece) as PieceSymbol;

  // Fork: the moved piece attacks two or more things that can't all be saved — the king, or pieces
  // worth more than it, or undefended pieces worth at least a minor piece.
  const targets: { piece: PieceSymbol; square: Square }[] = [];
  for (const row of c.board()) {
    for (const sq of row) {
      if (!sq || sq.color !== them) continue;
      if (!c.attackers(sq.square, me).includes(to)) continue;
      const worth = sq.type === "k" || rank(sq.type) > VALUE[piece] || (VALUE[sq.type] >= 3 && !c.isAttacked(sq.square, them));
      if (worth) targets.push({ piece: sq.type, square: sq.square });
    }
  }
  // A forking piece that can be taken at a profit isn't forking anything: every attacker must be the
  // king facing a defended piece, or worth at least as much as the forker it would trade for.
  const defended = c.isAttacked(to, me);
  const safe = c.attackers(to, them).every((s) => {
    const t = c.get(s)!.type;
    return defended && (t === "k" || VALUE[t] >= VALUE[piece]);
  });
  if (targets.length >= 2 && safe) return { kind: "fork", targets };

  // Pin / skewer: only for pieces that slide.
  if (piece === "b" || piece === "r" || piece === "q") {
    const dirs = piece === "q" ? [...DIRS.r, ...DIRS.b] : DIRS[piece];
    const f0 = FILES.indexOf(to[0]);
    const r0 = Number(to[1]);
    for (const [df, dr] of dirs) {
      const seen: { piece: PieceSymbol; square: Square; color: Color }[] = [];
      for (let f = f0 + df, r = r0 + dr; f >= 0 && f < 8 && r >= 1 && r <= 8 && seen.length < 2; f += df, r += dr) {
        const square = `${FILES[f]}${r}` as Square;
        const p = c.get(square);
        if (p) seen.push({ piece: p.type, square, color: p.color });
      }
      if (seen.length < 2 || seen[0].color !== them || seen[1].color !== them) continue;
      const [a, b] = seen;
      if (a.piece !== "p" && rank(b.piece) > rank(a.piece) && rank(a.piece) > 0)
        return { kind: "pin", pinned: { piece: a.piece, square: a.square }, behind: { piece: b.piece, square: b.square } };
      if (rank(a.piece) > rank(b.piece) && VALUE[b.piece] >= 3 && rank(a.piece) > VALUE[piece])
        return { kind: "skewer", front: { piece: a.piece, square: a.square }, behind: { piece: b.piece, square: b.square } };
    }
  }
  return null;
}

/** "forks your queen and rook", "pins your knight to your king", … from the victim's point of view. */
export function describeMotif(m: Motif, owner: "your" | "the") {
  const list = (ps: PieceSymbol[]) =>
    ps.length <= 2 ? ps.map((p) => `${owner} ${NAME[p]}`).join(" and ") : `${ps.slice(0, -1).map((p) => `${owner} ${NAME[p]}`).join(", ")} and ${owner} ${NAME[ps.at(-1)!]}`;
  if (m.kind === "fork") return `forks ${list(m.targets.map((t) => t.piece).sort((a, b) => rank(b) - rank(a)))}`;
  if (m.kind === "pin") return `pins ${owner} ${NAME[m.pinned.piece]} on ${m.pinned.square} to ${owner} ${NAME[m.behind.piece]}`;
  return `skewers ${owner} ${NAME[m.front.piece]}, winning ${owner} ${NAME[m.behind.piece]} behind it`;
}

/** If this line ends in mate, is it a back-rank mate (king stuck on its first rank, mated along it)? */
export function isBackRankMate(line: Move[]) {
  const last = line.at(-1);
  if (!last || !last.san.includes("#")) return false;
  const c = new Chess(last.after);
  const victim = c.turn();
  const homeRank = victim === "w" ? "1" : "8";
  const king = c.board().flat().find((s) => s && s.type === "k" && s.color === victim);
  return !!king && king.square[1] === homeRank && (last.piece === "r" || last.piece === "q") && last.to[1] === homeRank;
}
