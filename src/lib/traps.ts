// Trap school: well-known opening traps, each with the natural-looking mistake (the bait), the punish
// to find on the board, and how not to fall for it. Every line here is checked with Stockfish 19 by
// `npm run traps` (scripts/check-traps.mts), which saves what it found to traps.verified.json; the
// tests fail if a line changes without being checked again.
import { Chess } from "chess.js";
import { positionKey } from "./position-key.mjs";
import type { Puzzle } from "./practice";
import type { Side } from "./types";
import verified from "./traps.verified.json";

export type Trap = {
  id: string;
  /** "Légal trap": reads well after "the". */
  name: string;
  /** The opening it comes from, as players know it. */
  opening: string;
  /** The opening's page in the plans library (opening-plans.ts), when it has one. */
  openingId?: string;
  /** SAN from the start position, up to and including the victim's mistake. */
  moves: string;
  /** The trapper's winning line: their move, the best reply, their move… Played as find-the-move. */
  punish: string;
  /** What happens if the victim carries on naturally after the punish (SAN, optional). */
  then?: string;
  /** The victim's better move instead of the mistake (SAN), checked to hold by the engine. */
  instead?: string;
  /** Why the mistake looks natural. */
  bait: string;
  /** Why the punish works, shown once it's found. */
  point: string;
  /** How not to fall for it, in plain English. */
  avoid: string;
};

export const TRAPS: Trap[] = [
  // 1.e4 e5
  {
    id: "legal",
    name: "Légal trap",
    opening: "Philidor Defense",
    openingId: "philidor",
    moves: "e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1",
    punish: "Bxf7+ Ke7 Nd5#",
    instead: "dxe5",
    bait: "Black's bishop pins the knight on f3 to the queen, so 5.Nxe5 looks like a blunder that hands Black the queen for free.",
    point: "The queen was bait. The bishop check drives the king to e7, and the knight from c3 lands on d5 with mate.",
    avoid: "When a piece you've pinned suddenly moves, ask what it now attacks before you grab what it left behind. 5…dxe5 was the move: Black is worse, but far from mated.",
  },
  {
    id: "blackburne-shilling",
    name: "Blackburne Shilling trap",
    opening: "Italian Game: Blackburne Shilling Gambit",
    openingId: "italian",
    moves: "e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5 Qg5 Nxf7",
    punish: "Qxg2",
    then: "Rf1 Qxe4+ Be2 Nf3#",
    instead: "O-O",
    bait: "Black's queen hit both the knight on e5 and the pawn on g2. 5.Nxf7 forks the queen and the rook on h8, so it looks like White wins material.",
    point: "Black ignores the fork and takes on g2, hitting the rook on h1. Even White's best defence loses that rook, and the natural 6.Rf1 runs into 6…Qxe4+ 7.Be2 Nf3#, a smothered mate.",
    avoid: "Before you fork, check what your opponent's queen can take. 5.O-O was the move: the king guards g2 and White is only slightly worse.",
  },
  {
    id: "fishing-pole",
    name: "Fishing Pole trap",
    opening: "Ruy Lopez: Berlin Defense",
    openingId: "ruy-lopez",
    moves: "e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Ng4 h3 h5 hxg4",
    punish: "hxg4",
    bait: "Black's knight on g4 is offered for nothing. 6.hxg4 wins a whole piece.",
    point: "Taking back opens the h-file straight at White's king. The knight on f3 is attacked, and Black's queen and the rook on h8 come down the h-file: the engine gives Black a winning position.",
    avoid: "Don't open a file towards your own king to win a piece. White was already better and only had to leave the knight alone and carry on developing.",
  },
  {
    id: "noahs-ark",
    name: "Noah's Ark trap",
    opening: "Ruy Lopez: Modern Steinitz Defense",
    openingId: "ruy-lopez",
    moves: "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 d6 d4 b5 Bb3 Nxd4 Nxd4 exd4 Qxd4",
    punish: "c5",
    then: "Qd5 Be6 Qc6+ Bd7 Qd5 c4",
    instead: "c3",
    bait: "White wins back the pawn on d4, and the queen sits proudly in the centre.",
    point: "…c5 chases the queen, and …c4 next shuts the bishop on b3 in behind Black's pawns: the ark. The queen can harass Black's bishop, but after 9.Qd5 Be6 10.Qc6+ Bd7 11.Qd5 c4 the bishop on b3 is lost.",
    avoid: "With Black's pawns on a6 and b5, watch your bishop on b3: …c5 and …c4 can trap it. 8.c3 was the move instead of grabbing the pawn.",
  },
  {
    id: "petrov",
    name: "Petrov queen trap",
    opening: "Petrov's Defense",
    openingId: "petrov",
    moves: "e4 e5 Nf3 Nf6 Nxe5 Nxe4 Qe2 Nf6",
    punish: "Nc6+",
    instead: "Qe7",
    bait: "White's queen attacks the knight on e4, so 4…Nf6 simply retreats it.",
    point: "5.Nc6+ is a discovered check from the queen on e2, and the knight attacks Black's queen on d8. Black has to answer the check, and the queen is lost.",
    avoid: "With enemy queen and king on the same open file, block the file before anything else. 4…Qe7 was the move, and Black is only slightly worse.",
  },
  {
    id: "stafford",
    name: "Stafford Gambit trap",
    opening: "Petrov's Defense: Stafford Gambit",
    openingId: "petrov",
    moves: "e4 e5 Nf3 Nf6 Nxe5 Nc6 Nxc6 dxc6 d3 Bc5 Bg5",
    punish: "Nxe4",
    then: "Bxd8 Bxf2+ Ke2 Bg4#",
    instead: "Be2",
    bait: "6.Bg5 pins the knight on f6 to Black's queen. It looks like a normal developing move.",
    point: "6…Nxe4 breaks the pin and leaves the queen hanging on purpose. If White takes it with 7.Bxd8, then 7…Bxf2+ 8.Ke2 Bg4# is mate.",
    avoid: "In the Stafford, every white move has to watch f2 and e4. 6.Be2 was the move: it covers g4, and White stays clearly better.",
  },
  {
    id: "scholars-mate",
    name: "Scholar's mate",
    opening: "Bishop's Opening",
    moves: "e4 e5 Bc4 Nc6 Qh5 Nf6",
    punish: "Qxf7#",
    instead: "g6",
    bait: "3…Nf6 develops a knight and attacks White's queen. It's the move almost every beginner plays here.",
    point: "4.Qxf7 is mate: the bishop on c4 protects the queen, and the king has nowhere to go.",
    avoid: "When a queen and a bishop both aim at f7, defend it first. 3…g6 was the move: it blocks the queen, and Black is slightly better.",
  },
  {
    id: "kings-gambit-declined",
    name: "King's Gambit Declined trap",
    opening: "King's Gambit Declined: Classical Variation",
    openingId: "kings-gambit",
    moves: "e4 e5 f4 Bc5 fxe5",
    punish: "Qh4+",
    then: "g3 Qxe4+ Qe2 Qxh1",
    instead: "Nf3",
    bait: "Black's 2…Bc5 seems to leave the e5 pawn hanging, and 3.fxe5 takes it.",
    point: "3…Qh4+ comes in on the diagonal White opened with f4. After 4.g3, 4…Qxe4+ forks the king and the rook on h1, and Black wins the rook.",
    avoid: "After f4 the e1–h4 diagonal is open, and the bishop on c5 stops you castling. Develop first: 3.Nf3 was the move, guarding h4.",
  },
  // 1.e4, other replies
  {
    id: "siberian",
    name: "Siberian trap",
    opening: "Sicilian Defense: Smith-Morra Gambit",
    openingId: "sicilian",
    moves: "e4 c5 d4 cxd4 c3 dxc3 Nxc3 Nc6 Nf3 e6 Bc4 Qc7 O-O Nf6 Qe2 Ng4 h3",
    punish: "Nd4",
    then: "Nxd4 Qh2#",
    instead: "Rd1",
    bait: "Black's knight on g4 eyes h2, and 9.h3 asks it to leave.",
    point: "9…Nd4 hits the queen on e2 and opens the way for the queen on c7 to h2. If White takes the knight with 10.Nxd4, 10…Qh2 is mate; if the queen moves instead, the engine still gives Black a winning position.",
    avoid: "When a knight and queen are both aiming at h2, count what defends it before you push a pawn in front of your king. 9.Rd1 was the move, and the game is level.",
  },
  {
    id: "magnus-smith",
    name: "Magnus Smith trap",
    opening: "Sicilian Defense: Classical Variation",
    openingId: "sicilian",
    moves: "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 d6 Bc4 g6 Nxc6 bxc6 e5 dxe5",
    punish: "Bxf7+ Kxf7 Qxd8",
    instead: "Nd7",
    bait: "White's 8.e5 hits the knight on f6, and taking the pawn with 8…dxe5 looks like the natural answer.",
    point: "Taking on e5 opened the d-file between the two queens. 9.Bxf7+ drags the king away from d8, and 10.Qxd8 wins Black's queen.",
    avoid: "Before you open a file between the two queens, check whether a capture with check comes first. 8…Nd7 was the move.",
  },
  {
    id: "caro-kann-smothered-mate",
    name: "Caro-Kann smothered mate",
    opening: "Caro-Kann Defense: Karpov Variation",
    openingId: "caro-kann",
    moves: "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Qe2 Ngf6",
    punish: "Nd6#",
    instead: "Ndf6",
    bait: "5…Ngf6 develops the knight to its best square. It's the most natural move on the board.",
    point: "6.Nd6 is smothered mate. The e7 pawn can't take the knight, because the queen on e2 pins it to the king, and Black's own pieces fill every escape square.",
    avoid: "With White's queen on e2, the e7 pawn is pinned: keep an eye on d6. 5…Ndf6 was the move, hitting the knight on e4, and the game is level.",
  },
  // 1.d4
  {
    id: "elephant",
    name: "Elephant trap",
    opening: "Queen's Gambit Declined",
    openingId: "qgd",
    moves: "d4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 cxd5 exd5 Nxd5",
    punish: "Nxd5",
    then: "Bxd8 Bb4+ Qd2 Bxd2+ Kxd2 Kxd8",
    instead: "e3",
    bait: "The knight on f6 looks pinned to the queen, so the d5 pawn seems to hang. 6.Nxd5 grabs it.",
    point: "The pin isn't real. 6…Nxd5 gives up the queen, but after 7.Bxd8 Bb4+ White has to block with the queen, and Black takes it back and comes out a knight for a pawn ahead.",
    avoid: "A pin to the queen only holds if taking the queen costs more than it wins. 6.e3 was the move, and White keeps a small edge.",
  },
  {
    id: "queens-gambit-accepted",
    name: "Queen's Gambit Accepted trap",
    opening: "Queen's Gambit Accepted",
    openingId: "qga",
    moves: "d4 d5 c4 dxc4 e3 b5 a4 c6 axb5 cxb5",
    punish: "Qf3",
    instead: "Nf6",
    bait: "Black has held on to the extra c4 pawn with …b5 and …c6, and 5…cxb5 recaptures to keep it.",
    point: "With the b- and c-pawns gone, the long diagonal to a8 is empty. 6.Qf3 hits the rook, Black can't cover it without losing material, and the engine gives White a winning position.",
    avoid: "Holding a gambit pawn with …b5 and …c6 can open the long diagonal to your rook. 5…Nf6 was the move: develop instead of recapturing.",
  },
  {
    id: "lasker",
    name: "Lasker trap",
    opening: "Albin Countergambit",
    moves: "d4 d5 c4 e5 dxe5 d4 e3 Bb4+ Bd2 dxe3 Bxb4",
    punish: "exf2+",
    then: "Ke2 fxg1=N+",
    instead: "fxe3",
    bait: "6.Bxb4 takes the bishop that gave check. White seems to be a piece up.",
    point: "6…exf2+ checks the king and attacks the knight on g1. After 7.Ke2, 7…fxg1=N+ takes the knight and promotes to a new knight, with check, and Black wins. (The board here always makes a queen, so the puzzle stops at 6…exf2+.)",
    avoid: "Before you take a piece, look at the pawns closest to your king. 6.fxe3 was the move, and the game is about level.",
  },
  {
    id: "englund",
    name: "Englund Gambit trap",
    opening: "Englund Gambit",
    moves: "d4 e5 dxe5 Nc6 Nf3 Qe7 Bf4 Qb4+ Bd2 Qxb2 Bc3",
    punish: "Bb4",
    then: "Qd2 Bxc3 Qxc3 Qc1#",
    instead: "Nc3",
    bait: "Black's queen has taken on b2 and attacks the rook on a1. 6.Bc3 hits the queen and seems to save the rook with tempo.",
    point: "6…Bb4 pins the bishop on c3 to the king, and White can't hold everything together: the engine gives Black a winning position. If 7.Qd2 Bxc3 8.Qxc3, the queen mates on c1.",
    avoid: "Don't chase a queen with a piece that can be pinned to your king. 6.Nc3 was the move, and White is clearly better.",
  },
  {
    id: "kieninger",
    name: "Kieninger trap",
    opening: "Budapest Gambit",
    moves: "d4 Nf6 c4 e5 dxe5 Ng4 Bf4 Nc6 Nf3 Bb4+ Nbd2 Qe7 a3 Ngxe5 axb4",
    punish: "Nd3#",
    instead: "e3",
    bait: "8.axb4 takes a whole bishop for free.",
    point: "8…Nd3 is mate. The e2 pawn can't take the knight because Black's queen pins it to the king, and White's own pieces fill every escape square.",
    avoid: "When your opponent leaves a piece hanging, look for their checks first, especially on the file your king is on. 8.e3 was the move, and the game is level.",
  },
  {
    id: "dutch-hopton",
    name: "Dutch Defense rook trap",
    opening: "Dutch Defense: Hopton Attack",
    openingId: "dutch",
    moves: "d4 f5 Bg5 h6 Bh4 g5 Bg3 f4 e3 h5 Bd3 Rh6",
    punish: "Qxh5+ Rxh5 Bg6#",
    instead: "d5",
    bait: "6…Rh6 defends the h5 pawn and brings the rook into play sideways.",
    point: "7.Qxh5+ gives up the queen to drag the rook onto h5. Then 8.Bg6 is mate: with the f-pawn gone, the diagonal to e8 is open and the king has no square.",
    avoid: "Pushing …f5, …g5 and …h5 strips your own king. Before you defend a pawn, look at every check: 6…d5 was the move.",
  },
  // Other first moves
  {
    id: "froms-gambit",
    name: "From's Gambit trap",
    opening: "Bird Opening: From's Gambit",
    moves: "f4 e5 fxe5 d6 exd6 Bxd6 Nc3",
    punish: "Qh4+",
    then: "g3 Qxg3+ hxg3 Bxg3#",
    instead: "Nf3",
    bait: "4.Nc3 develops a knight. It looks harmless.",
    point: "1.f4 opened the e1–h4 diagonal. 4…Qh4+ leaves White only 5.g3, and 5…Qxg3+ 6.hxg3 Bxg3 is mate.",
    avoid: "After 1.f4, close the diagonal to your king before anything else. 4.Nf3 was the move: the knight guards h4.",
  },
  {
    id: "halosar",
    name: "Halosar trap",
    opening: "Blackmar-Diemer Gambit",
    moves: "d4 d5 e4 dxe4 Nc3 Nf6 f3 exf3 Qxf3 Qxd4 Be3 Qb4 O-O-O Bg4",
    punish: "Nb5",
    then: "Bxf3 Nxc7#",
    instead: "c6",
    bait: "7…Bg4 attacks White's queen with a developing move.",
    point: "8.Nb5 ignores the attack on the queen and aims at c7. If Black takes the queen with 8…Bxf3, 9.Nxc7 is mate: the rook on d1 covers the d-file. The engine gives White a winning position whatever Black does.",
    avoid: "Before you attack the queen, check what the other pieces threaten, especially a knight near c7 with a rook on the d-file. 7…c6 was the move: it covers b5, and Black is slightly better.",
  },
];

/** What the engine check covered: a trap whose key changes must be checked again. */
export const trapKey = (t: Pick<Trap, "moves" | "punish" | "then" | "instead">) => [t.moves, t.punish, t.then ?? "", t.instead ?? ""].join("|");

export type TrapCheck = {
  /** trapKey of the trap as it was checked. */
  key: string;
  depth: number;
  /** White-POV scores: with the victim's best move, and right after the mistake. */
  before: { cp?: number; mate?: number };
  after: { cp?: number; mate?: number };
  /** The victim's best move instead of the mistake (SAN). */
  best: string;
};

/** What the engine found when it checked this trap (scripts/check-traps.mts). */
export function trapCheck(id: string): TrapCheck | undefined {
  return (verified as Record<string, TrapCheck>)[id];
}

export function getTrap(id: string) {
  return TRAPS.find((t) => t.id === id);
}

export type TrapLine = {
  /** Every position from the start to just after the mistake. */
  fens: string[];
  /** Moves in UCI, the mistake last. */
  ucis: string[];
  sans: string[];
  victim: Side;
  trapper: Side;
  /** 1-based ply of the mistake. */
  ply: number;
  punish: { san: string; uci: string }[];
  then: { san: string; uci: string }[];
  /** Position after the punish (and after "then", if any). */
  fenPunished: string;
  fenThen?: string;
};

const lines = new Map<string, TrapLine>();

/** The trap's moves played out. Throws if a move is illegal (the tests make sure none is). */
export function trapLine(t: Trap): TrapLine {
  const cached = lines.get(t.id);
  if (cached) return cached;
  const c = new Chess();
  const fens = [c.fen()];
  const ucis: string[] = [];
  const sans: string[] = [];
  for (const san of t.moves.split(" ")) {
    const m = c.move(san);
    ucis.push(m.lan);
    sans.push(m.san);
    fens.push(c.fen());
  }
  const victim = fens.at(-2)!.split(" ")[1] as Side;
  const play = (list?: string) => (list ? list.split(" ").map((san) => c.move(san)).map((m) => ({ san: m.san, uci: m.lan })) : []);
  const punish = play(t.punish);
  const fenPunished = c.fen();
  const then = play(t.then);
  const line: TrapLine = {
    fens,
    ucis,
    sans,
    victim,
    trapper: victim === "w" ? "b" : "w",
    ply: ucis.length,
    punish,
    then,
    fenPunished,
    fenThen: then.length ? c.fen() : undefined,
  };
  lines.set(t.id, line);
  return line;
}

/** "5…Bxd1", "6.Bxf7+" for the move played at 1-based `ply`. */
export function plyLabel(ply: number, san: string) {
  const n = Math.ceil(ply / 2);
  return ply % 2 === 1 ? `${n}.${san}` : `${n}…${san}`;
}

/** A run of moves numbered like a book, starting at 1-based `ply`: "6.Bxf7+ Ke7 7.Nd5#". */
export function numberedFrom(ply: number, sans: string[]) {
  return sans.map((san, i) => (i === 0 || (ply + i) % 2 === 1 ? plyLabel(ply + i, san) : san)).join(" ");
}

/** The trap as a puzzle for the shared board: the position after the mistake, the punish to find. */
export function trapPuzzle(t: Trap): Puzzle {
  const l = trapLine(t);
  return { id: `trap:${t.id}`, fen: l.fens.at(-1)!, lastMove: l.ucis.at(-1), line: l.punish.map((m) => m.uci) };
}

export type TrapHit = {
  trap: Trap;
  /** 1-based ply of the mistake in the game. */
  ply: number;
  victim: Side;
  /**
   * The trapper played the punish: its first move (or any mate, when the punish is a mate in one), and
   * no other move of theirs went astray while the victim followed the line. Undefined when the game
   * stopped right after the mistake.
   */
  punished?: boolean;
};

function followedPunish(l: TrapLine, fens: string[], ucis: string[], i: number): boolean | undefined {
  for (let k = 0; k < l.punish.length; k++) {
    const played = ucis[i + 1 + k];
    if (played === undefined) return k === 0 ? undefined : true;
    if (played === l.punish[k].uci) continue;
    if (k % 2 === 1) return true; // the victim went another way: the punish had already landed
    // Any mate counts, as on the puzzle board.
    return !!fens[i + 2 + k] && new Chess(fens[i + 2 + k]).isCheckmate();
  }
  return true;
}

/**
 * Traps a game ran into: a mistake is the trap's when it is played from the trap's position (by
 * placement, side to move and castling rights, so other move orders count too). Earliest first.
 * `fens` has every position from the start; `ucis` every move.
 */
export function findTraps(fens: string[], ucis: string[]): TrapHit[] {
  const hits: TrapHit[] = [];
  for (const trap of TRAPS) {
    const l = trapLine(trap);
    const key = positionKey(l.fens.at(-2)!);
    const mistake = l.ucis.at(-1);
    for (let i = 0; i < ucis.length; i++) {
      if (ucis[i] !== mistake || positionKey(fens[i]) !== key) continue;
      hits.push({ trap, ply: i + 1, victim: l.victim, punished: followedPunish(l, fens, ucis, i) });
      break;
    }
  }
  return hits.sort((a, b) => a.ply - b.ply);
}

/** Opening groups for the trap list, the same as the plans library's. */
export const TRAP_GROUPS = ["1.e4 e5", "1.e4, other replies", "1.d4", "Other first moves"] as const;

export function trapGroup(t: Trap): (typeof TRAP_GROUPS)[number] {
  const [a, b] = t.moves.split(" ");
  if (a === "e4") return b === "e5" ? "1.e4 e5" : "1.e4, other replies";
  if (a === "d4") return "1.d4";
  return "Other first moves";
}
