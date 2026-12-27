// Why an opening move goes wrong and why the other one works, for the fix in Your openings. Material comes
// first, from the same rules as the review's notes. When nothing is lost, it's usually time or squares: a
// queen that gets chased, a piece in another one's way. Every sentence is checked on the board or in
// Stockfish's line; when none fits, it says who is better and leaves it there.
import { Chess, type Color, type Move, type PieceSymbol, type Square } from "chess.js";
import { forSide, playLine } from "./analysis";
import { explainMove, payoff } from "./explain";
import { sanWords } from "./levels";
import { fenAfter, type LineMistake } from "./lines";
import { moveLabel } from "./opening-trainer";
import { plainNote } from "./plain";
import { bestCapture, motifOf, NAME, VALUE } from "./tactics";
import type { PositionEval, Side } from "./types";

const COLOR: Record<Side, string> = { w: "White", b: "Black" };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const list = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
const plyOf = (m: Move) => (Number(m.before.split(" ")[5]) - 1) * 2 + (m.color === "b" ? 1 : 0);
const named = (m: Move, plain: boolean) => (plain ? sanWords(m.san) : moveLabel(plyOf(m), m.san));

const HOME: Record<Color, Partial<Record<PieceSymbol, string[]>>> = {
  w: { n: ["b1", "g1"], b: ["c1", "f1"], q: ["d1"], r: ["a1", "h1"] },
  b: { n: ["b8", "g8"], b: ["c8", "f8"], q: ["d8"], r: ["a8", "h8"] },
};
/** Where each knight belongs. */
const KNIGHT: Record<string, string> = { f3: "g1", c3: "b1", f6: "g8", c6: "b8" };
/** A piece in front of one of these pawns keeps it, and the bishop behind it, at home. */
const BLOCKS: Record<string, [string, string]> = { d3: ["d2", "c1"], e3: ["e2", "f1"], d6: ["d7", "c8"], e6: ["e7", "f8"] };
const CENTER = ["d4", "e4", "d5", "e5"];

const atHome = (c: Chess, color: Color) => (["n", "b"] as const).flatMap((t) => HOME[color][t]!.filter((sq) => c.get(sq as Square)?.type === t && c.get(sq as Square)?.color === color)).length;
const has = (c: Chess, sq: string, type: PieceSymbol, color: Color) => {
  const p = c.get(sq as Square);
  return p?.type === type && p.color === color;
};

/** The enemy moves of the engine's line that go after the piece on `sq` while it stands there. */
function chase(after: PositionEval, sq: Square, piece: PieceSymbol, me: Color): Move[] | undefined {
  const line = playLine(after.fen, after.pv, 5);
  const theirs: Move[] = [];
  for (const m of line) {
    if (m.color === me) {
      if (m.from === sq) return undefined; // it left before anything hit it
      continue;
    }
    theirs.push(m);
    const c = new Chess(m.after);
    if (!c.get(sq) || c.get(sq)!.color !== me) return undefined;
    const by = c.attackers(sq, m.color).filter((a) => a === m.to);
    if (by.length && (VALUE[m.piece] < VALUE[piece] || !c.isAttacked(sq, me))) return theirs;
  }
  return undefined;
}

export type WhyInput = { path: string[]; played: string; before: PositionEval; after: PositionEval; beginner?: boolean };

/** What the move you keep playing runs into. */
export function whyNot({ path, played, before, after, beginner = false }: WhyInput): string {
  const board = new Chess(fenAfter(path));
  const move = board.move(played);
  const me = move.color;
  const winBefore = forSide(before, me);
  const winAfter = forSide(after, me);
  const input = { move, before, after, winBefore, winAfter };
  const reply = playLine(after.fen, after.pv, 12);
  const lost = payoff(before.fen, [move, ...reply], me, -1, 1);
  if (lost || after.mate !== undefined) {
    if (beginner) return plainNote(input).problem;
    return explainMove(input).problem;
  }

  const says: string[] = [];
  const them = COLOR[me === "w" ? "b" : "w"];
  const hit = chase(after, move.to, move.piece, me);
  const again = move.piece !== "p" && !HOME[me][move.piece]?.includes(move.from) && !move.captured;
  const blocked = BLOCKS[move.to];
  const knight = KNIGHT[move.to];
  if (move.piece === "q" && atHome(board, me) >= 3) {
    says.push(knight && has(board, knight, "n", me) ? "The queen comes out early and takes your knight’s best square." : "The queen comes out before your other pieces.");
  } else if (move.piece !== "p" && blocked && has(board, blocked[0], "p", me)) {
    says.push(`Your ${NAME[move.piece]} on ${move.to} stands in front of your ${move.to[0]}-pawn${has(board, blocked[1], "b", me) ? ", and the bishop behind it stays shut in" : ""}.`);
  } else if (again && atHome(board, me) >= 2) {
    says.push(`Your ${NAME[move.piece]} moves again while your other pieces wait at home.`);
  } else if (move.piece === "p" && move.from[0] === "f" && has(board, me === "w" ? "e1" : "e8", "k", me)) {
    says.push("Moving the f-pawn opens your king up.");
  } else if (move.piece === "p" && "ah".includes(move.from[0]) && atHome(board, me) >= 3) {
    says.push("A pawn on the side of the board does nothing for your pieces or the center.");
  } else if (move.piece === "n" && "ah".includes(move.to[0])) {
    says.push("On the edge of the board, your knight reaches fewer squares.");
  }
  if (hit) {
    const last = hit.at(-1)!;
    const it = !says.length ? `your ${NAME[move.piece]}` : move.piece === "q" ? "her" : "it";
    says.push(hit.length === 1 ? `${them} plays ${named(last, beginner)} and attacks ${it}, so you have to move again.` : `${them} plays ${list(hit.slice(0, -1).map((m) => named(m, beginner)))}, then ${named(last, beginner)} attacks ${it}.`);
  } else if (reply[0]) {
    const r = reply[0];
    const take = r.piece === "p" && CENTER.includes(r.to) ? " and takes the center" : "";
    says.push(`${them}’s best answer is ${named(r, beginner)}${take}${says.length ? "." : `, and ${standing(winAfter)}.`}`);
  } else says.push(`${cap(standing(winAfter))}.`);
  return says.join(" ");
}

const standing = (win: number) => (win >= 55 ? "you give away part of your lead" : win >= 45 ? "your lead is gone" : win >= 30 ? "you’re worse" : "you’re much worse");

/** What a move in the opening does, most telling first: "It guards your pawn on e5 and brings a knight out." */
export function whyThis(path: string[], san: string, instead?: string): string {
  const fen = fenAfter(path);
  const was = new Chess(fen);
  const m = new Chess(fen).move(san);
  const now = new Chess(m.after);
  const me = m.color;
  const them: Color = me === "w" ? "b" : "w";
  const out: string[] = [];
  const guards = was
    .board()
    .flat()
    .filter((p) => p && p.color === me && p.type !== "k" && p.square !== m.from)
    .filter((p) => was.attackers(p!.square, them).length > was.attackers(p!.square, me).length && now.attackers(p!.square, me).includes(m.to) && !was.attackers(p!.square, me).includes(m.from))
    .sort((a, b) => VALUE[b!.type] - VALUE[a!.type])[0];
  if (m.captured) out.push(bestCapture(m.after).gain >= VALUE[m.captured] ? `takes the ${NAME[m.captured]} on ${m.to}` : `wins the ${NAME[m.captured]} on ${m.to}`);
  // Attacked by something cheaper, a piece has to go even when it's protected.
  const cheaper = m.captured ? undefined : attackedBy(was, m.from, them).find((a) => VALUE[a.type] < VALUE[m.piece]);
  if (cheaper && !attackedBy(now, m.to, them).some((a) => VALUE[a.type] < VALUE[m.piece])) out.push(`gets your ${NAME[m.piece]} away from the ${NAME[cheaper.type]} on ${cheaper.square}, which attacks it`);
  else if (was.isAttacked(m.from, them) && !was.isAttacked(m.from, me) && !m.captured) out.push(`takes your ${NAME[m.piece]} out of danger`);
  if (guards) out.push(`guards your ${NAME[guards.type]} on ${guards.square}`);
  if (m.isKingsideCastle() || m.isQueensideCastle()) out.push("gets your king to safety and a rook into the game");
  else if ((m.piece === "n" || m.piece === "b") && HOME[me][m.piece]!.includes(m.from)) out.push(`brings a ${NAME[m.piece]} out`);
  const motif = motifOf(m);
  const target = !motif && !m.captured ? prey(m) : undefined;
  if (motif?.kind === "fork") out.push(`attacks ${list(motif.targets.map((t) => `the ${NAME[t.piece]}`))} at once`);
  else if (target) out.push(`attacks the ${NAME[target.type]} on ${target.square}`);
  if (m.piece === "p") {
    const opens = (["b", "q"] as const).flatMap((t) => HOME[me][t]!.filter((sq) => has(now, sq, t, me)).map((sq) => sq as Square)).filter((sq) => was.moves({ square: sq }).length === 0 && mobile(now.fen(), sq, me));
    if (CENTER.includes(m.to) && !m.captured) out.push("takes space in the center");
    if (opens.some((sq) => HOME[me].b!.includes(sq))) out.push("opens the way for a bishop");
    if (!out.length && ["c", "d", "e"].includes(m.to[0])) out.push("holds the center");
  }
  if (instead && new Chess(fen).move(instead).piece === "q" && m.piece !== "q") out.push("keeps your queen safe at home");
  if (!out.length) out.push(`puts your ${NAME[m.piece]} on ${m.to}, Stockfish’s choice here`);
  return `It ${list(out.slice(0, 3))}.`;
}

/** The pieces of `by` that could take on `sq`; the king only counts when it may. */
const attackedBy = (c: Chess, sq: Square, by: Color) =>
  c
    .attackers(sq, by)
    .map((a) => ({ square: a, type: c.get(a)!.type }))
    .filter((a) => a.type !== "k");

/** An enemy piece the move attacks that isn't protected, or is worth more. */
function prey(m: Move) {
  const c = new Chess(m.after);
  return c
    .board()
    .flat()
    .filter((p) => !!p)
    .filter((p) => p!.color !== m.color && p!.type !== "k" && c.attackers(p!.square, m.color).includes(m.to))
    .filter((p) => VALUE[p!.type] > VALUE[m.piece] || !c.isAttacked(p!.square, p!.color))
    .sort((a, b) => VALUE[b!.type] - VALUE[a!.type])[0];
}

/** Whether the piece on `sq` can move once it's its side's turn again. */
function mobile(fen: string, sq: Square, color: Color) {
  const parts = fen.split(" ");
  parts[1] = color;
  parts[3] = "-";
  try {
    return new Chess(parts.join(" ")).moves({ square: sq }).length > 0;
  } catch {
    return false; // their king would be in check: the move gives one
  }
}

/** The fix in a line: "After 2.Nf3, play 2…Nc6", or in words for a player just starting. */
export function fixTitle(path: string[], better: string, beginner = false) {
  const last = path.at(-1);
  if (beginner) return last ? `After ${sanWords(last)}, play ${sanWords(better)}` : `Start with ${sanWords(better)}`;
  const move = moveLabel(path.length, better);
  return last ? `After ${moveLabel(path.length - 1, last)}, play ${move}` : `Open with ${move}`;
}

/** "You keep playing 2…Qf6", or "You sometimes play" when it's fewer than a third of your games there. */
export function habitTitle({ spot, move }: Pick<LineMistake, "spot" | "move">, beginner = false) {
  return `You ${move.games * 3 >= spot.games ? "keep playing" : "sometimes play"} ${beginner ? sanWords(move.san) : moveLabel(spot.ply, move.san)}`;
}
