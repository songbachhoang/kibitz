import type { Color, Square } from 'chess.js';

// Squares as columns and rows from White's side: a8 is 0,0 and h1 is 7,7. The board turns round when it's drawn.

export type PieceCode = `${Color}${'p' | 'n' | 'b' | 'r' | 'q' | 'k'}`;
export type Placement = Partial<Record<Square, PieceCode>>;

export const col = (sq: string) => {
  'worklet';
  return sq.charCodeAt(0) - 97;
};
export const row = (sq: string) => {
  'worklet';
  return 56 - sq.charCodeAt(1);
};
export const squareAt = (c: number, r: number) => {
  'worklet';
  return (String.fromCharCode(97 + c) + String.fromCharCode(56 - r)) as Square;
};

/** The pieces of a FEN by square. */
export function placement(fen: string): Placement {
  const out: Placement = {};
  fen
    .split(' ')[0]
    .split('/')
    .forEach((line, r) => {
      let c = 0;
      for (const ch of line) {
        if (ch >= '1' && ch <= '8') c += Number(ch);
        else {
          const lower = ch.toLowerCase();
          out[squareAt(c, r)] = `${ch === lower ? 'b' : 'w'}${lower}` as PieceCode;
          c++;
        }
      }
    });
  return out;
}

/** A piece on its way from one square to another; `leaves` once the pieces have landed (it was taken). */
export type Travel = { code: PieceCode; from: Square; to: Square; leaves?: boolean };

/**
 * How one position turns into the next: the pieces that stay, slide and are taken. `move` is the move
 * between them when it's known (a pawn that queens can't be recognised by its looks).
 */
export function travel(before: Placement, after: Placement, move?: { from: Square; to: Square }): Travel[] {
  const out: Travel[] = [];
  const gone = new Map<Square, PieceCode>();
  const came: Square[] = [];
  for (const sq of Object.keys(before) as Square[]) if (before[sq] !== after[sq]) gone.set(sq, before[sq]!);
  for (const sq of Object.keys(after) as Square[]) {
    if (before[sq] === after[sq]) out.push({ code: after[sq]!, from: sq, to: sq });
    else came.push(sq);
  }
  for (const to of came) {
    const code = after[to]!;
    let from: Square | undefined;
    if (move?.to === to && gone.has(move.from)) from = move.from;
    else {
      let best = Infinity;
      for (const [sq, c] of gone) {
        const away = Math.hypot(col(sq) - col(to), row(sq) - row(to));
        if (c === code && sq !== move?.from && away < best) [from, best] = [sq, away];
      }
      // Going back over a queening: the pawn slides back from where the queen stood.
      if (!from && code[1] === 'p')
        for (const [sq, c] of gone) if (c[0] === code[0] && Math.abs(col(sq) - col(to)) <= 1 && Math.abs(row(sq) - row(to)) === 1) from = sq;
    }
    if (from) gone.delete(from);
    out.push({ code, from: from ?? to, to });
  }
  // Taken pieces stay under the one that takes them until it lands.
  for (const [sq, code] of gone) out.push({ code, from: sq, to: sq, leaves: true });
  return out;
}
