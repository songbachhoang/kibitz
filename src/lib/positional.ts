// Rule-based positional features, the ideas a coach names when a move is bad without losing material:
// king safety, pawn structure, outposts, open files, development, king activity in the endgame.
// They only describe a position; comparing two positions (after the game move and after the engine's
// move) is what turns them into a reason. Every reason needs a clear difference, so a wrong reason is
// rarer than a missing one.
import { Chess, type PieceSymbol, type Square } from "chess.js";
import { is960 } from "./chess960";
import { NAME, passTurn } from "./tactics";

type Color = "w" | "b";
const FILES = "abcdefgh";
const other = (c: Color): Color => (c === "w" ? "b" : "w");
const sq = (f: number, r: number) => `${FILES[f]}${r}` as Square;
const fileOf = (s: Square) => FILES.indexOf(s[0]);
const rankOf = (s: Square) => Number(s[1]);
/** Ranks counted from `c`'s side: 1 is its back rank. */
const relRank = (r: number, c: Color) => (c === "w" ? r : 9 - r);

type Piece = { type: PieceSymbol; color: Color; square: Square };

export type Features = {
  king?: Square;
  /** Castled: king on its back rank on the g/h or a/b/c files. */
  castled: boolean;
  /** Can still castle on at least one side. */
  canCastle: boolean;
  /** Own pawns covering the king: one per file around it, one or two ranks in front. */
  shield: number;
  /** Files around the king with no pawn of its own. */
  openNearKing: string[];
  /** Enemy attacks on the squares around the king (each attacker per square counts once). */
  kingAttacks: number;
  isolated: Square[];
  doubled: string[]; // files with two or more own pawns
  passed: Square[];
  /** Own knights and bishops on outposts: in the enemy half, defended by a pawn, safe from enemy pawns. */
  outposts: { square: Square; piece: PieceSymbol }[];
  /** Own rooks on files with no pawn of either colour (open) or none of their own (half-open). */
  rookFiles: { square: Square; file: string; open: boolean }[];
  bishopPair: boolean;
  /** Knights and bishops still on their starting squares. */
  undeveloped: number;
  /** Legal moves this side would have if it were its turn (undefined when the other side is in check). */
  mobility?: number;
  /** King's distance from the four centre squares (0 in the centre, 3 in a corner). */
  kingCentre?: number;
  /** Sum of piece values, pawns included. */
  material: number;
};

const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

function pieces(c: Chess): Piece[] {
  return c.board().flat().filter((p): p is Piece => !!p) as Piece[];
}

export function features(fen: string, side: Color): Features {
  const c = new Chess(fen);
  const all = pieces(c);
  const mine = all.filter((p) => p.color === side);
  const theirs = all.filter((p) => p.color !== side);
  const myPawns = mine.filter((p) => p.type === "p");
  const theirPawns = theirs.filter((p) => p.type === "p");
  const pawnFiles = (ps: Piece[]) => ps.map((p) => fileOf(p.square));
  const forward = side === "w" ? 1 : -1;

  const king = mine.find((p) => p.type === "k")?.square;
  const kf = king ? fileOf(king) : -1;
  const kr = king ? rankOf(king) : -1;
  const homeRank = side === "w" ? 1 : 8;
  const rights = fen.split(" ")[2] ?? "-";
  const canCastle = side === "w" ? /[KQA-H]/.test(rights) : /[kqa-h]/.test(rights);
  // A Chess960 king can start on those files: he hasn't castled while he still can.
  const castled = !!king && kr === homeRank && (kf >= 6 || kf <= 2) && !(canCastle && is960(fen));

  let shield = 0;
  const openNearKing: string[] = [];
  let kingAttacks = 0;
  if (king) {
    for (let f = kf - 1; f <= kf + 1; f++) {
      if (f < 0 || f > 7) continue;
      const covered = [1, 2].some((d) => {
        const r = kr + d * forward;
        if (r < 1 || r > 8) return false;
        const p = c.get(sq(f, r));
        return !!p && p.type === "p" && p.color === side;
      });
      if (covered) shield++;
      if (!myPawns.some((p) => fileOf(p.square) === f)) openNearKing.push(FILES[f]);
      for (let r = kr - 1; r <= kr + 1; r++) {
        if (r < 1 || r > 8 || (f === kf && r === kr)) continue;
        kingAttacks += c.attackers(sq(f, r), other(side)).length;
      }
    }
  }

  const isolated = myPawns
    .filter((p) => !pawnFiles(myPawns).some((f) => Math.abs(f - fileOf(p.square)) === 1))
    .map((p) => p.square);
  const counts = new Map<number, number>();
  for (const f of pawnFiles(myPawns)) counts.set(f, (counts.get(f) ?? 0) + 1);
  const doubled = [...counts].filter(([, n]) => n > 1).map(([f]) => FILES[f]);
  const ahead = (r: number, from: number) => (side === "w" ? r > from : r < from);
  const passed = myPawns
    .filter((p) => !theirPawns.some((t) => Math.abs(fileOf(t.square) - fileOf(p.square)) <= 1 && ahead(rankOf(t.square), rankOf(p.square))))
    .map((p) => p.square);

  const outposts = mine
    .filter((p) => p.type === "n" || p.type === "b")
    .filter((p) => {
      const f = fileOf(p.square);
      const r = rankOf(p.square);
      const rel = relRank(r, side);
      if (rel < 4 || rel > 6) return false;
      const defendedByPawn = [f - 1, f + 1].some((df) => {
        if (df < 0 || df > 7) return false;
        const back = c.get(sq(df, r - forward));
        return !!back && back.type === "p" && back.color === side;
      });
      // No enemy pawn on a neighbouring file that could still come down and attack the square.
      const chaseable = theirPawns.some((t) => Math.abs(fileOf(t.square) - f) === 1 && ahead(rankOf(t.square), r));
      return defendedByPawn && !chaseable;
    })
    .map((p) => ({ square: p.square, piece: p.type }));

  const rookFiles = mine
    .filter((p) => p.type === "r")
    .map((p) => {
      const f = fileOf(p.square);
      const own = myPawns.some((x) => fileOf(x.square) === f);
      const enemy = theirPawns.some((x) => fileOf(x.square) === f);
      return own ? null : { square: p.square, file: FILES[f], open: !enemy };
    })
    .filter((x): x is { square: Square; file: string; open: boolean } => !!x);

  const bishops = mine.filter((p) => p.type === "b");
  const bishopPair = bishops.some((b) => (fileOf(b.square) + rankOf(b.square)) % 2 === 0) && bishops.some((b) => (fileOf(b.square) + rankOf(b.square)) % 2 === 1);

  const starts = side === "w" ? { n: ["b1", "g1"], b: ["c1", "f1"] } : { n: ["b8", "g8"], b: ["c8", "f8"] };
  const atHome = (p: Piece) =>
    is960(fen) ? (p.type === "n" || p.type === "b") && rankOf(p.square) === homeRank : (p.type === "n" && starts.n.includes(p.square)) || (p.type === "b" && starts.b.includes(p.square));
  const undeveloped = mine.filter(atHome).length;

  let mobility: number | undefined;
  if (c.turn() === side) mobility = c.inCheck() ? undefined : c.moves().length; // in check, moves say nothing about activity
  else {
    const flipped = passTurn(fen);
    if (flipped) mobility = new Chess(flipped).moves().length;
  }

  const kingCentre = king ? Math.max(Math.max(3 - kf, kf - 4), Math.max(4 - kr, kr - 5)) : undefined;
  const material = mine.reduce((s, p) => s + VALUE[p.type], 0);

  return { king, castled, canCastle, shield, openNearKing, kingAttacks, isolated, doubled, passed, outposts, rookFiles, bishopPair, undeveloped, mobility, kingCentre, material };
}

/** Pieces other than pawns and kings, both sides: 62 at the start, 20 or less is an endgame here. */
export function pieceMaterial(fen: string) {
  let n = 0;
  for (const ch of fen.split(" ")[0].toLowerCase()) if ("nbrq".includes(ch)) n += VALUE[ch as PieceSymbol];
  return n;
}

export type Theme =
  | "loose-piece"
  | "fork"
  | "pin"
  | "skewer"
  | "back-rank"
  | "king-attack"
  | "missed-tactic"
  | "bad-trade"
  | "king-safety"
  | "pawns"
  | "activity"
  | "development"
  | "endgame-king"
  | "prophylaxis";

export type Reason = { theme: Theme; text: string; weight: number };

const newOnes = <T,>(a: T[], b: T[], key: (x: T) => string) => a.filter((x) => !b.some((y) => key(y) === key(x)));

/**
 * Why position `good` (after the engine's move and the reply) is better for `side` than `bad` (after
 * the game move and the reply). Both positions should have the same side to move. Returns the
 * clearest reasons first, phrased as what the better move does ("keeps…", "puts…").
 */
export function compareFor(bad: string, good: string, side: Color, opts: { opening?: boolean } = {}): Reason[] {
  const B = features(bad, side);
  const G = features(good, side);
  const oB = features(bad, other(side));
  const oG = features(good, other(side));
  const out: Reason[] = [];
  const endgame = pieceMaterial(good) <= 20;

  // King safety (not in an endgame, where the king should come out).
  if (!endgame) {
    // Only a king still in the middle "gets castled": one that stepped off its castled corner (Kh2) already is.
    const centred = !!B.king && "def".includes(B.king[0]);
    if (!B.castled && G.castled && centred) out.push({ theme: "king-safety", text: "gets your king castled", weight: B.canCastle ? 2.5 : 3 });
    else if (!B.castled && !B.canCastle && G.canCastle) out.push({ theme: "king-safety", text: "keeps your right to castle", weight: 3 });
    // Pawn cover only compares like with like: the same king square in both lines.
    const sameKing = !!B.king && B.king === G.king;
    if (sameKing && G.shield - B.shield >= 1 && B.castled)
      out.push({ theme: "king-safety", text: "keeps the pawns in front of your king", weight: 2 + G.shield - B.shield });
    const opened = newOnes(B.openNearKing, G.openNearKing, (x) => x);
    if (sameKing && opened.length && B.king && pieceMaterial(bad) >= 30) {
      const where = opened[0] === B.king[0] ? "in front of" : "next to";
      out.push({ theme: "king-safety", text: `keeps the ${opened[0]}-file ${where} your king closed`, weight: 2.5 });
    }
    if (B.kingAttacks - G.kingAttacks >= 3)
      out.push({ theme: "king-safety", text: "keeps your opponent's pieces away from your king", weight: 1.5 + (B.kingAttacks - G.kingAttacks) / 3 });
  }

  // Pawn structure.
  const theirNewPassed = newOnes(oB.passed, oG.passed, (x) => x);
  if (theirNewPassed.length)
    out.push({ theme: "pawns", text: `doesn't give your opponent a passed pawn on ${theirNewPassed[0]}`, weight: endgame ? 3.5 : 2 });
  const myNewPassed = newOnes(G.passed, B.passed, (x) => x);
  if (myNewPassed.length) out.push({ theme: "pawns", text: `gives you a passed pawn on ${myNewPassed[0]}`, weight: endgame ? 3.5 : 2 });
  const newIsolated = newOnes(B.isolated, G.isolated, (x) => x);
  if (newIsolated.length) out.push({ theme: "pawns", text: `avoids an isolated pawn on ${newIsolated[0]}`, weight: 1.5 });
  const newDoubled = newOnes(B.doubled, G.doubled, (x) => x);
  if (newDoubled.length) out.push({ theme: "pawns", text: `avoids doubled pawns on the ${newDoubled[0]}-file`, weight: 1.5 });

  // Piece activity.
  const outpost = newOnes(G.outposts, B.outposts, (x) => x.square)[0];
  if (outpost) out.push({ theme: "activity", text: `puts your ${NAME[outpost.piece]} on ${outpost.square}, an outpost no pawn can chase it from`, weight: 2.5 });
  const theirOutpost = newOnes(oB.outposts, oG.outposts, (x) => x.square)[0];
  if (theirOutpost)
    out.push({ theme: "activity", text: `stops your opponent's ${NAME[theirOutpost.piece]} settling on ${theirOutpost.square}`, weight: 2 });
  const rook = newOnes(G.rookFiles, B.rookFiles, (x) => x.file)[0]; // by file: a rook already on that file isn't new there
  if (rook) {
    // A rook that was already there had its file opened for it (16.e5); one that wasn't moved there.
    const was = new Chess(bad).get(rook.square);
    const kind = rook.open ? "open" : "half-open";
    const text = was && was.type === "r" && was.color === side ? `opens the ${rook.file}-file for your rook` : `puts your rook on the ${kind} ${rook.file}-file`;
    out.push({ theme: "activity", text, weight: rook.open ? 2 : 1.5 });
  }
  if (B.bishopPair === false && G.bishopPair && oB.bishopPair === oG.bishopPair)
    out.push({ theme: "activity", text: "keeps your pair of bishops", weight: 1.5 });
  if (B.mobility !== undefined && G.mobility !== undefined && G.mobility - B.mobility >= 8 && G.mobility >= B.mobility * 1.3)
    out.push({ theme: "activity", text: `keeps your pieces active (${G.mobility} moves instead of ${B.mobility})`, weight: 1 + (G.mobility - B.mobility) / 10 });

  // Development, only in the opening.
  if (opts.opening && B.undeveloped - G.undeveloped >= 1)
    out.push({ theme: "development", text: "develops another piece", weight: 2 });

  // King activity in the endgame.
  if (endgame && B.kingCentre !== undefined && G.kingCentre !== undefined && B.kingCentre - G.kingCentre >= 1 && G.material <= 20)
    out.push({ theme: "endgame-king", text: "brings your king toward the centre", weight: 2 + B.kingCentre - G.kingCentre });

  return out.sort((a, b) => b.weight - a.weight);
}

/** "a and b", "a, b and c". */
export function joinReasons(texts: string[]) {
  return texts.length <= 1 ? (texts[0] ?? "") : `${texts.slice(0, -1).join(", ")} and ${texts.at(-1)}`;
}
