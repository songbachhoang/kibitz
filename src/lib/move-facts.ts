// What a move does, as facts the board shows: what it takes, guards, attacks or gets out of danger.
// Used for the fix in Your openings and for the notes in a review.
import { Chess, type Color, type Move, type PieceSymbol, type Square } from "chess.js";
import { bestCapture, motifOf, NAME, VALUE } from "./tactics";

export const HOME: Record<Color, Partial<Record<PieceSymbol, string[]>>> = {
  w: { n: ["b1", "g1"], b: ["c1", "f1"], q: ["d1"], r: ["a1", "h1"] },
  b: { n: ["b8", "g8"], b: ["c8", "f8"], q: ["d8"], r: ["a8", "h8"] },
};
export const CENTER = ["d4", "e4", "d5", "e5"];
export const has = (c: Chess, sq: string, type: PieceSymbol, color: Color) => {
  const p = c.get(sq as Square);
  return p?.type === type && p.color === color;
};
export const list = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

/** Most telling first: "guards your pawn on e5", "brings a knight out". Empty when nothing stands out. */
export function moveFacts(m: Move): string[] {
  const was = new Chess(m.before);
  const now = new Chess(m.after);
  const me = m.color;
  const them: Color = me === "w" ? "b" : "w";
  const out: string[] = [];
  // Your pieces with more attackers than defenders, the most valuable first.
  const loose = was
    .board()
    .flat()
    .filter((p) => p && p.color === me && p.type !== "k" && p.square !== m.from && was.attackers(p.square, them).length > was.attackers(p.square, me).length)
    .map((p) => p!)
    .sort((a, b) => VALUE[b.type] - VALUE[a.type]);
  const guards = loose.find((p) => now.attackers(p.square, me).includes(m.to) && !was.attackers(p.square, me).includes(m.from));
  // The move stands in the way of one of those attackers.
  const blocks = loose
    .flatMap((p) => attackedBy(was, p.square, them).map((by) => ({ p, by })))
    .find(({ p, by }) => by.square !== m.to && ["b", "r", "q"].includes(by.type) && !now.attackers(p.square, them).includes(by.square));
  if (m.captured) out.push(bestCapture(m.after).gain >= VALUE[m.captured] ? `takes the ${NAME[m.captured]} on ${m.to}` : `wins the ${NAME[m.captured]} on ${m.to}`);
  // Attacked by something cheaper, a piece has to go even when it's protected.
  const cheaper = m.captured ? undefined : attackedBy(was, m.from, them).find((a) => VALUE[a.type] < VALUE[m.piece]);
  if (cheaper && !attackedBy(now, m.to, them).some((a) => VALUE[a.type] < VALUE[m.piece])) out.push(`gets your ${NAME[m.piece]} out of reach of the ${NAME[cheaper.type]} on ${cheaper.square}`);
  else if (was.isAttacked(m.from, them) && !was.isAttacked(m.from, me) && !m.captured && (now.isAttacked(m.to, me) || !now.isAttacked(m.to, them))) out.push(`takes your ${NAME[m.piece]} out of danger`);
  if (guards) out.push(`guards your ${NAME[guards.type]} on ${guards.square}`);
  const motif = motifOf(m);
  const target = !motif && !m.captured ? prey(m) : undefined;
  const hits = motif?.kind === "fork" || !!target;
  const block = blocks && !guards ? `blocks the ${NAME[blocks.by.type]}'s line to your ${NAME[blocks.p.type]} on ${blocks.p.square}` : "";
  if (block && !hits) out.push(block);
  if (m.isKingsideCastle() || m.isQueensideCastle()) out.push("gets your king to safety and a rook into the game");
  else if ((m.piece === "n" || m.piece === "b") && HOME[me][m.piece]!.includes(m.from)) out.push(`brings a ${NAME[m.piece]} out`);
  if (motif?.kind === "fork") out.push(`attacks ${list(motif.targets.map((t) => `the ${NAME[t.piece]}`))} at once`);
  else if (target) out.push(`attacks the ${NAME[target.type]} on ${target.square}`);
  if (block && hits) out.push(block);
  if (m.piece === "p") {
    const opens = (["b", "q"] as const).flatMap((t) => HOME[me][t]!.filter((sq) => has(now, sq, t, me)).map((sq) => sq as Square)).filter((sq) => was.moves({ square: sq }).length === 0 && mobile(now.fen(), sq, me));
    if (CENTER.includes(m.to) && !m.captured) out.push("takes space in the center");
    if (opens.some((sq) => HOME[me].b!.includes(sq))) out.push("opens the way for a bishop");
    if (!out.length && ["c", "d", "e"].includes(m.to[0])) out.push("holds the center");
  }
  return out;
}

/** The pieces of `by` that could take on `sq`; the king only counts when it may. */
export const attackedBy = (c: Chess, sq: Square, by: Color) =>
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
