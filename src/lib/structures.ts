// Pawn structures: the shape of the pawns decides the plans, so naming the structure is how a coach
// says what each side should be doing once the opening is over. Detection looks at pawns only and
// asks for the defining pawns exactly, so a structure is named only when it's really there.
import type { Side } from "./types";

export type StructureId =
  | "iqp"
  | "hanging-pawns"
  | "carlsbad"
  | "hedgehog"
  | "maroczy"
  | "open-sicilian"
  | "french-chain"
  | "kid-chain"
  | "stonewall"
  | "open-centre";

export type Structure = {
  id: StructureId;
  name: string;
  /** The name inside a sentence: "the pawns formed an isolated queen's pawn". */
  phrase: string;
  /** One line: what the structure is. */
  summary: string;
  /** Who usually has it, said about the owner ("the side with the isolated pawn"). */
  owner: string;
  /** Plans for the side that has the structure, and for the other side. Symmetrical structures have one list. */
  plans: { owner: string[]; other: string[] } | { both: string[] };
  /** An example position and the squares that matter. */
  example: { fen: string; squares: string[] };
};

export const STRUCTURES: Structure[] = [
  {
    id: "iqp",
    name: "Isolated queen's pawn",
    phrase: "an isolated queen's pawn",
    summary: "A d-pawn with no pawns of its own on the c- and e-files. It gives space and open lines, but it can't be defended by a pawn.",
    owner: "the side with the isolated pawn",
    plans: {
      owner: [
        "Play actively: the pawn gives your pieces the e5 and c5 squares and open files.",
        "Attack on the kingside, with a knight on e5 and the bishop and queen aimed at the king.",
        "Look for the d4–d5 break to open the position while your pieces are better placed.",
        "Avoid trading pieces: every trade brings you closer to an endgame where the pawn is just weak.",
      ],
      other: [
        "Blockade the square in front of the pawn (d5) with a knight.",
        "Trade pieces, especially the attacking ones.",
        "Pile up on the pawn with rooks and queen once the attack is gone; in the endgame it often falls.",
      ],
    },
    example: { fen: "r1bq1rk1/pp2bppp/2n1pn2/8/3P4/2NB1N2/PP3PPP/R1BQ1RK1 w - - 0 1", squares: ["d4", "d5", "e5"] },
  },
  {
    id: "hanging-pawns",
    name: "Hanging pawns",
    phrase: "hanging pawns",
    summary: "Two pawns side by side on the c- and d-files, with no pawns of their own on the b- and e-files.",
    owner: "the side with the hanging pawns",
    plans: {
      owner: [
        "Keep the pawns side by side: together they control a lot of central squares.",
        "Push one of them (d5 or c5) at the right moment to open lines for your pieces.",
        "Use the space behind them for an attack before the other side can organise pressure.",
      ],
      other: [
        "Put rooks on the c- and d-files and pressure the pawns.",
        "Force one of them to advance, then blockade the square in front of the other: it becomes a weak, backward pawn.",
      ],
    },
    example: { fen: "r2q1rk1/p3bppp/1p2pn2/8/2PP4/5N2/P3BPPP/R2Q1RK1 w - - 0 1", squares: ["c4", "d4"] },
  },
  {
    id: "carlsbad",
    name: "Carlsbad structure",
    phrase: "a Carlsbad structure",
    summary: "From the Queen's Gambit Exchange: White pawns on d4 and e3, Black pawns on c6 and d5, the c-file half-open for White.",
    owner: "White in the Queen's Gambit Exchange",
    plans: {
      owner: [
        "The minority attack: push the b-pawn to b5 to trade it for Black's c-pawn and leave Black a weak pawn on c6 or d5.",
        "Rooks on the half-open c-file, then the b-file.",
        "Or prepare the central break e3–e4 with f3, when your pieces are ready.",
      ],
      other: [
        "Play on the kingside: a knight on e4, the queen and rooks swinging over, sometimes ...f5.",
        "Meet b5 with ...cxb5 or ...c5 only when it doesn't leave a weak pawn behind.",
      ],
    },
    example: { fen: "r1bq1rk1/pp1nbppp/2p2n2/3p4/3P4/2NBPN2/PP3PPP/R2QK2R w KQ - 0 1", squares: ["b4", "b5", "c6", "d5"] },
  },
  {
    id: "hedgehog",
    name: "Hedgehog",
    phrase: "a hedgehog",
    summary: "Black pawns on a6, b6, d6 and e6 against White pawns on c4 and e4: Black waits behind a compact wall.",
    owner: "the side with the pawns on a6, b6, d6 and e6",
    plans: {
      owner: [
        "Develop behind the pawns and wait: White's extra space is hard to use.",
        "Prepare the breaks ...b5 and ...d5. When one works, your pieces suddenly come alive.",
      ],
      other: [
        "Keep control of b5 and d5 so the breaks never work.",
        "Don't overreach: the space is an advantage only while the breaks stay shut.",
      ],
    },
    example: { fen: "r2qkb1r/1b3ppp/pp1ppn2/8/2P1P3/2N2N2/PP2BPPP/R1BQK2R w KQkq - 0 1", squares: ["b5", "d5"] },
  },
  {
    id: "maroczy",
    name: "Maroczy bind",
    phrase: "a Maroczy bind",
    summary: "White pawns on c4 and e4 with no d-pawn, against a Sicilian: White grips the d5 square.",
    owner: "the side with the pawns on c4 and e4",
    plans: {
      owner: [
        "Keep the grip: control d5 and stop ...b5 and ...d5.",
        "Use your space slowly; the other side has few active moves.",
      ],
      other: [
        "Trade minor pieces: with fewer pieces the bind matters less.",
        "Prepare a break: ...b5, ...f5 or ...d5, and only play it when it works.",
      ],
    },
    example: { fen: "r1bqk2r/pp2ppbp/2np1np1/8/2PNP3/2N1B3/PP2BPPP/R2QK2R w KQkq - 0 1", squares: ["c4", "e4", "d5"] },
  },
  {
    id: "open-sicilian",
    name: "Open Sicilian",
    phrase: "an Open Sicilian structure",
    summary: "White has traded the d-pawn for Black's c-pawn: White has more space in the centre, Black the half-open c-file.",
    owner: "White in an Open Sicilian",
    plans: {
      owner: [
        "Use your lead in space and development: put a knight on d4 and attack on the kingside (f4, g4, or castle long and push the pawns).",
        "Watch the d5 square and the half-open c-file.",
      ],
      other: [
        "Counterattack on the queenside: ...b5, the half-open c-file, pressure on c3 and e4.",
        "The ...d5 break frees your game whenever it works.",
      ],
    },
    example: { fen: "rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 1", squares: ["d4", "c8", "d5"] },
  },
  {
    id: "french-chain",
    name: "French pawn chain",
    phrase: "a French pawn chain",
    summary: "White pawns on d4 and e5 against Black pawns on d5 and e6: the centre is locked.",
    owner: "the side with the pawns on d4 and e5",
    plans: {
      owner: [
        "Use the space on the kingside: f4–f5, pieces towards the king.",
        "Defend the base of the chain on d4.",
      ],
      other: [
        "Hit the chain at its base with ...c5, then at its head with ...f6.",
        "Your light-squared bishop is shut in: trade it, or bring it out via b7 or a6.",
      ],
    },
    example: { fen: "r1bqkbnr/pp3ppp/2n1p3/2ppP3/3P4/2P2N2/PP3PPP/RNBQKB1R w KQkq - 0 1", squares: ["d4", "e5", "c5", "f6"] },
  },
  {
    id: "kid-chain",
    name: "King's Indian chain",
    phrase: "a King's Indian pawn chain",
    summary: "White pawns on d5 and e4 against Black pawns on d6 and e5: the centre is closed and each side attacks on a wing.",
    owner: "the side with the pawns on d5 and e4",
    plans: {
      owner: [
        "Attack on the queenside: c4–c5 to open the c-file, with your pieces there.",
        "Keep the kingside closed long enough for your attack to land first.",
      ],
      other: [
        "Attack on the kingside: ...f5, ...f4 and ...g5, then bring pieces towards the king.",
        "It's a race: count tempi, and don't stop to defend the queenside unless you must.",
      ],
    },
    example: { fen: "r1bq1rk1/pppnnpbp/3p2p1/3Pp3/2P1P3/2N2N2/PP2BPPP/R1BQ1RK1 w - - 0 1", squares: ["d5", "e4", "c5", "f5"] },
  },
  {
    id: "stonewall",
    name: "Stonewall",
    phrase: "a stonewall",
    summary: "Pawns on c3, d4, e3 and f4 (or c6, d5, e6 and f5 for Black): a solid wall with a hole in front of it on e4 (e5).",
    owner: "the side with the stonewall",
    plans: {
      owner: [
        "Put a knight on e5 and attack on the kingside.",
        "Your dark-squared bishop is blocked by your pawns: keep it out of the way, or trade it.",
      ],
      other: [
        "Occupy the hole on e4 with a knight; it can't be chased by a pawn.",
        "Trade the light-squared bishops: then the holes are permanent.",
      ],
    },
    example: { fen: "r1bq1rk1/pp1nbppp/2p1pn2/3p4/2PP1P2/2NBPN2/PP4PP/R1BQ1RK1 w - - 0 1", squares: ["e4", "e5"] },
  },
  {
    id: "open-centre",
    name: "Open centre",
    phrase: "an open centre",
    summary: "No pawns on the d- and e-files: the centre is open and pieces decide.",
    owner: "both sides",
    plans: {
      both: [
        "Develop fast and get your king safe: open lines reach the king quickly.",
        "Put rooks on the open d- and e-files.",
        "Active pieces matter more than structure; one tempo can decide.",
      ],
    },
    example: { fen: "r2q1rk1/ppp2ppp/2nb1n2/8/8/2NB1N2/PPP2PPP/R2Q1RK1 w - - 0 1", squares: ["d1", "e1", "d8", "e8"] },
  },
];

export function getStructure(id: string) {
  return STRUCTURES.find((s) => s.id === id);
}

// ---- Detection --------------------------------------------------------------------------------

/** Pawns as "file+rank" strings, e.g. "d4", for White (P) and Black (p). */
type Pawns = { P: Set<string>; p: Set<string> };

function pawnsOf(fen: string): Pawns {
  const P = new Set<string>();
  const p = new Set<string>();
  fen
    .split(" ")[0]
    .split("/")
    .forEach((row, i) => {
      let f = 0;
      for (const ch of row) {
        if (/\d/.test(ch)) f += Number(ch);
        else {
          if (ch === "P") P.add(`${"abcdefgh"[f]}${8 - i}`);
          if (ch === "p") p.add(`${"abcdefgh"[f]}${8 - i}`);
          f += 1;
        }
      }
    });
  return { P, p };
}

/** The same structure seen from Black's side: ranks flipped, colours swapped. */
function mirror({ P, p }: Pawns): Pawns {
  const flip = (s: Set<string>) => new Set([...s].map((q) => `${q[0]}${9 - Number(q[1])}`));
  return { P: flip(p), p: flip(P) };
}

const onFile = (s: Set<string>, f: string) => [...s].some((q) => q[0] === f);
const all = (s: Set<string>, ...qs: string[]) => qs.every((q) => s.has(q));

/** Each detector reads the pawns with the owner as White, except the hedgehog (see detect()). */
const DETECT: [StructureId, (x: Pawns) => boolean][] = [
  // Written the way it's played: the hedgehog side is Black, facing White's pawns on c4 and e4.
  ["hedgehog", ({ P, p }) => all(P, "c4", "e4") && !onFile(P, "d") && all(p, "a6", "b6", "d6", "e6") && !onFile(p, "c")],
  ["maroczy", ({ P, p }) => all(P, "c4", "e4") && !onFile(P, "d") && onFile(p, "d") && !onFile(p, "c")],
  [
    "open-sicilian",
    ({ P, p }) => P.has("e4") && !onFile(P, "d") && !P.has("c4") && !onFile(p, "c") && onFile(p, "d") && onFile(p, "e"),
  ],
  ["carlsbad", ({ P, p }) => P.has("d4") && !onFile(P, "c") && onFile(P, "e") && all(p, "c6", "d5") && !onFile(p, "e")],
  ["hanging-pawns", ({ P, p }) => all(P, "c4", "d4") && !onFile(P, "b") && !onFile(P, "e") && !onFile(p, "c") && !onFile(p, "d")],
  ["iqp", ({ P, p }) => P.has("d4") && !onFile(P, "c") && !onFile(P, "e") && !onFile(p, "d")],
  ["french-chain", ({ P, p }) => all(P, "d4", "e5") && all(p, "d5", "e6")],
  ["kid-chain", ({ P, p }) => all(P, "d5", "e4") && all(p, "d6", "e5")],
  ["stonewall", ({ P }) => all(P, "d4", "e3", "f4") && (P.has("c3") || P.has("c4"))],
];

export type Detected = { id: StructureId; owner: Side | "both" };

/** The structure on the board, if one is clearly there. */
export function detect(fen: string): Detected | undefined {
  const pawns = pawnsOf(fen);
  if (!["d", "e"].some((f) => onFile(pawns.P, f) || onFile(pawns.p, f))) return { id: "open-centre", owner: "both" };
  const mirrored = mirror(pawns);
  // The hedgehog is Black's structure; its detector is written with the hedgehog side as Black.
  if (DETECT[0][1](pawns)) return { id: "hedgehog", owner: "b" };
  if (DETECT[0][1](mirrored)) return { id: "hedgehog", owner: "w" };
  for (const [id, test] of DETECT.slice(1)) {
    if (test(pawns)) return { id, owner: "w" };
    if (test(mirrored)) return { id, owner: "b" };
  }
  return undefined;
}

/** The plan for `side` in a detected structure. */
export function planFor(d: Detected, side: Side): string[] {
  const s = getStructure(d.id)!;
  if ("both" in s.plans) return s.plans.both;
  return d.owner === side ? s.plans.owner : s.plans.other;
}

/**
 * The structure that held longest over these positions, if it held for at least `minPlies` of them.
 * Used for the middlegame of a game: the structure the plans were about.
 */
export function mainStructure(fens: string[], minPlies = 6): (Detected & { from: number }) | undefined {
  const runs = new Map<string, { d: Detected; count: number; from: number }>();
  fens.forEach((fen, i) => {
    const d = detect(fen);
    if (!d) return;
    const key = `${d.id}:${d.owner}`;
    const r = runs.get(key);
    if (r) r.count += 1;
    else runs.set(key, { d, count: 1, from: i });
  });
  const best = [...runs.values()].sort((a, b) => b.count - a.count || a.from - b.from)[0];
  return best && best.count >= minPlies ? { ...best.d, from: best.from } : undefined;
}
