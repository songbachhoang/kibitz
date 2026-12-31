// What each common opening is about: the idea, and the plan for each side once the moves you
// remember run out. Matched to a game by its Lichess opening name (see openings.ts).
import type { StructureId } from "./structures";
import type { Side } from "./types";

export type OpeningPlan = {
  id: string;
  name: string;
  /** Lichess opening names this plan covers: an exact family name, or one followed by ":" or ",". */
  names: string[];
  /** The main line, in SAN, to show on the board. */
  moves: string;
  idea: string;
  white: string[];
  black: string[];
  structures?: StructureId[];
};

export const OPENINGS: OpeningPlan[] = [
  // 1.e4 e5
  {
    id: "italian",
    name: "Italian Game",
    names: ["Italian Game"],
    moves: "e4 e5 Nf3 Nc6 Bc4",
    idea: "White's bishop aims at f7, the weakest square near Black's king, and both sides race to develop and castle.",
    white: [
      "Build the centre with c3 and d4, or play slowly with d3, castle, Re1 and bring the queen's knight round via d2 and f1 to g3.",
      "Keep an eye on f7: Ng5 ideas work when Black's knight on f6 has left the defence.",
    ],
    black: [
      "Develop with ...Bc5 or ...Nf6, castle, and hold the e5 pawn.",
      "Free your game with ...d5 when White's centre allows it.",
      "Before every move, check f7: a knight on g5 and the bishop on c4 both hit it.",
    ],
  },
  {
    id: "ruy-lopez",
    name: "Ruy Lopez",
    names: ["Ruy Lopez"],
    moves: "e4 e5 Nf3 Nc6 Bb5",
    idea: "White's bishop pressures the knight that defends e5. A slow, strategic fight for the centre.",
    white: [
      "Castle, Re1, then c3 and d4 for a big centre.",
      "Bring the queen's knight round via d2 and f1 to g3, then press on the kingside.",
    ],
    black: [
      "Ask the bishop with ...a6 and ...b5, then hold e5 with ...d6.",
      "Expand on the queenside with ...c5, or strike back with ...d5 when you're ready.",
    ],
  },
  {
    id: "scotch",
    name: "Scotch Game",
    names: ["Scotch Game"],
    moves: "e4 e5 Nf3 Nc6 d4 exd4 Nxd4",
    idea: "White opens the centre at once: open lines and fast development matter more than structure.",
    white: ["Centralise the knight on d4, develop fast and castle.", "Push e5 when it gains time against Black's pieces."],
    black: ["Hit the knight on d4 right away with ...Bc5 or ...Nf6.", "Free your game with ...d5 and develop quickly; an open centre punishes the slower side."],
  },
  {
    id: "four-knights",
    name: "Four Knights Game",
    names: ["Four Knights Game"],
    moves: "e4 e5 Nf3 Nc6 Nc3 Nf6",
    idea: "Both sides develop knights first. Solid and symmetrical; small edges in development decide.",
    white: ["Play Bb5 (the Spanish Four Knights) or open the centre with d4 (the Scotch Four Knights).", "Castle early and play for the d5 square."],
    black: ["Mirror with ...Bb4, or play ...Nd4 to challenge the bishop on b5.", "Don't keep copying White for too long: in symmetrical positions the side to move often gets there first."],
  },
  {
    id: "petrov",
    name: "Petrov's Defense",
    names: ["Petrov's Defense"],
    moves: "e4 e5 Nf3 Nf6",
    idea: "Black counterattacks e4 instead of defending e5. Solid and symmetrical.",
    white: ["After 3.Nxe5 d6 4.Nf3 Nxe4 5.d4, use your small lead in development.", "Castle and put a rook on the e-file against Black's knight."],
    black: [
      "After 3.Nxe5, play 3...d6 first: 3...Nxe4? 4.Qe2 wins material.",
      "Develop quickly and keep the symmetry until your pieces are out.",
    ],
  },
  {
    id: "vienna",
    name: "Vienna Game",
    names: ["Vienna Game"],
    moves: "e4 e5 Nc3",
    idea: "White keeps f4 in reserve: a King's Gambit with a knight already out.",
    white: ["Play f4 to open the f-file, or Bc4 and aim at f7.", "Develop quickly; the attack depends on it."],
    black: ["Develop with ...Nf6 and strike in the centre with ...d5.", "Meet f4 with ...d5 or ...exf4 followed by quick development."],
  },
  {
    id: "kings-gambit",
    name: "King's Gambit",
    names: ["King's Gambit"],
    moves: "e4 e5 f4",
    idea: "White gives a pawn to open the f-file and take the centre. Sharp: development and king safety decide.",
    white: ["Take the centre with d4, develop fast, castle, and use the open f-file against f7.", "Your own king is airy too: don't leave it in the centre."],
    black: [
      "Take the pawn and develop, or give it back with ...d5 to free your pieces.",
      "Open lines towards White's king: it's the side that weakened itself.",
    ],
  },
  {
    id: "philidor",
    name: "Philidor Defense",
    names: ["Philidor Defense"],
    moves: "e4 e5 Nf3 d6",
    idea: "Black defends e5 with a pawn: solid but cramped.",
    white: ["Play d4, develop and castle: you get more space for free.", "Use the space: Black's pieces have few good squares."],
    black: ["Keep a pawn on e5 with ...Nd7, ...Be7 and castle.", "Free your game with ...c6 and later ...b5 or ...d5."],
  },
  // 1.e4, other replies
  {
    id: "sicilian",
    name: "Sicilian Defense",
    names: ["Sicilian Defense"],
    moves: "e4 c5",
    idea: "Black fights for d4 with a wing pawn. The position becomes unbalanced: White attacks the king, Black counterattacks on the queenside.",
    white: [
      "Open the game with Nf3 and d4: you get more space and a lead in development (the Open Sicilian).",
      "Attack on the kingside: f4, g4, or castle long and push your pawns.",
      "Or play quietly with c3 and d4 (the Alapin), avoiding the main lines.",
    ],
    black: [
      "Use the half-open c-file and queenside play: ...a6, ...b5, rooks on c8.",
      "The ...d5 break equalises whenever it works.",
      "Your king may be safer uncastled than castled into an attack: castle only when it's safe.",
    ],
    structures: ["open-sicilian", "maroczy", "hedgehog"],
  },
  {
    id: "french",
    name: "French Defense",
    names: ["French Defense"],
    moves: "e4 e6 d4 d5",
    idea: "Black challenges e4 with pawns. Solid, but the light-squared bishop is shut in behind e6.",
    white: ["Gain space with e5 and attack on the kingside.", "Defend the base of the chain on d4."],
    black: ["Attack the chain with ...c5 and ...f6.", "Trade your problem bishop, or bring it out via b7 or a6."],
    structures: ["french-chain", "iqp"],
  },
  {
    id: "caro-kann",
    name: "Caro-Kann Defense",
    names: ["Caro-Kann Defense"],
    moves: "e4 c6 d4 d5",
    idea: "Like the French, but Black's light-squared bishop gets out before ...e6. Very solid.",
    white: ["Gain space with e5, or open the game with Nc3 and exd5.", "Against the solid setup, use your extra space slowly."],
    black: ["Develop the light-squared bishop to f5 or g4 before playing ...e6.", "Then strike with ...c5 to challenge the centre."],
    structures: ["iqp", "carlsbad"],
  },
  {
    id: "scandinavian",
    name: "Scandinavian Defense",
    names: ["Scandinavian Defense"],
    moves: "e4 d5 exd5 Qxd5",
    idea: "Black trades the e-pawn at once and brings the queen out early.",
    white: ["Develop with tempo: Nc3 hits the queen, and keep gaining time on it.", "Use the extra central pawn on d4."],
    black: ["Put the queen on a5, d6 or d8, then develop with ...Nf6, ...c6 and ...Bf5 or ...Bg4.", "Get the bishop out before ...e6, and castle."],
  },
  {
    id: "pirc",
    name: "Pirc Defense",
    names: ["Pirc Defense"],
    moves: "e4 d6 d4 Nf6 Nc3 g6",
    idea: "Black lets White build a big centre, then attacks it from the side.",
    white: ["Use the centre: f4 (the Austrian Attack), or Be3, Qd2 and h4 against the fianchettoed king.", "Don't let the centre be undermined for free."],
    black: ["Fianchetto, castle, then hit the centre with ...c5 or ...e5.", "Wait for White to overextend, then counterattack."],
  },
  {
    id: "alekhine",
    name: "Alekhine Defense",
    names: ["Alekhine Defense"],
    moves: "e4 Nf6 e5 Nd5",
    idea: "Black's knight invites White's pawns forward, then attacks them.",
    white: ["Take the space, but keep your pawns defended; don't overextend.", "Develop quickly so the pawns have pieces behind them."],
    black: ["Attack the pawns with ...d6, ...Bg4 and ...c5.", "Once the centre breaks, your pieces get the squares the pawns left."],
  },
  // 1.d4 d5
  {
    id: "qgd",
    name: "Queen's Gambit Declined",
    names: ["Queen's Gambit Declined"],
    moves: "d4 d5 c4 e6",
    idea: "Black holds d5 with ...e6. Solid; the light-squared bishop on c8 is Black's problem piece.",
    white: ["Pressure d5 with Nc3, Bg5 and Nf3.", "In the Exchange (cxd5 exd5), play the minority attack with b4–b5."],
    black: ["Develop with ...Nf6, ...Be7 and castle.", "Free your game with ...c5 or ...e5, and find a job for the c8 bishop."],
    structures: ["carlsbad", "iqp", "hanging-pawns"],
  },
  {
    id: "qga",
    name: "Queen's Gambit Accepted",
    names: ["Queen's Gambit Accepted"],
    moves: "d4 d5 c4 dxc4",
    idea: "Black takes the pawn for a while, giving White the centre in return for free development.",
    white: ["Win the pawn back with e3 and Bxc4, or take the centre with e4.", "An isolated d-pawn often follows: play actively with it."],
    black: ["Don't try to keep the pawn: develop with ...Nf6 and ...e6.", "Hit the centre with ...c5, and ...a6 and ...b5 when useful."],
    structures: ["iqp"],
  },
  {
    id: "slav",
    name: "Slav Defense",
    names: ["Slav Defense"],
    moves: "d4 d5 c4 c6",
    idea: "Black supports d5 with the c-pawn, keeping the light-squared bishop free.",
    white: ["Develop with Nf3, Nc3 and e3.", "If Black takes on c4, play a4 to stop ...b5 and win the pawn back."],
    black: ["Develop the bishop to f5 or g4 before ...e6.", "Then castle and free your game with ...c5 or ...e5."],
  },
  {
    id: "semi-slav",
    name: "Semi-Slav Defense",
    names: ["Semi-Slav Defense"],
    moves: "d4 d5 c4 c6 Nc3 Nf6 Nf3 e6",
    idea: "A solid triangle of pawns (c6, d5, e6) that can turn sharp: Black may take on c4 and push ...b5.",
    white: ["Play e3, Bd3 and the e4 break, or pin with Bg5.", "Use your space in the centre before Black's queenside pawns roll."],
    black: ["Take on c4 and expand with ...b5, or prepare ...e5 to free the position.", "Your c8 bishop needs a plan: ...b6 and ...Bb7, or after ...dxc4 and ...b5."],
  },
  {
    id: "london",
    name: "London System",
    names: ["Queen's Pawn Game: London System", "Queen's Pawn Game: Accelerated London System"],
    moves: "d4 d5 Nf3 Nf6 Bf4",
    idea: "White sets up the same way against almost anything: pawns on c3, d4 and e3, bishop on f4.",
    white: ["Build the pyramid c3, d4, e3, then Bd3, Nbd2 and castle.", "Put a knight on e5 and attack on the kingside."],
    black: ["Hit the centre with ...c5 and the b2 pawn with ...Qb6.", "Offer to trade White's strong bishop with ...Bd6."],
  },
  // 1.d4 Nf6
  {
    id: "kings-indian",
    name: "King's Indian Defense",
    names: ["King's Indian Defense"],
    moves: "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6",
    idea: "Black lets White build a big centre, then attacks it, often after locking it: each side attacks on its own wing.",
    white: ["Take the centre, and after ...e5 push d5 and attack on the queenside with c5.", "Keep the kingside closed while your attack comes first."],
    black: ["Play ...e5; if the centre locks, attack with ...f5, ...f4 and ...g5.", "It's a race: count the moves."],
    structures: ["kid-chain"],
  },
  {
    id: "nimzo-indian",
    name: "Nimzo-Indian Defense",
    names: ["Nimzo-Indian Defense"],
    moves: "d4 Nf6 c4 e6 Nc3 Bb4",
    idea: "Black pins the knight that supports e4, ready to give up the bishop pair to double White's c-pawns.",
    white: ["Play a3 or Qc2 to keep your structure, and aim for e4.", "If you get the bishop pair, open the position for it."],
    black: ["Control e4, and take on c3 when doubled pawns hurt White.", "Hit the doubled pawns with ...c5 and ...Na5 or ...Ba6."],
  },
  {
    id: "queens-indian",
    name: "Queen's Indian Defense",
    names: ["Queen's Indian Defense"],
    moves: "d4 Nf6 c4 e6 Nf3 b6",
    idea: "Black controls e4 from a distance with a bishop on b7.",
    white: ["Fianchetto with g3 and Bg2 to meet the b7 bishop, then Nc3 and e4.", "Play for the e4 break when you can support it."],
    black: ["Keep control of e4 with ...Bb7, ...Ne4 and sometimes ...f5.", "Free your game with ...c5 or ...d5."],
  },
  {
    id: "grunfeld",
    name: "Grünfeld Defense",
    names: ["Grünfeld Defense"],
    moves: "d4 Nf6 c4 g6 Nc3 d5",
    idea: "Black gives White a big centre, then attacks it with pieces and the c-pawn.",
    white: ["Take the centre with cxd5 and e4, support d4 with Be3 and Rc1.", "Push d5 when it gains space and keeps the bishop on g7 blocked."],
    black: ["Attack d4 with ...c5, ...Bg7 and ...Nc6.", "Trade pieces while the centre is under pressure; then the centre can become a target."],
  },
  {
    id: "benoni",
    name: "Benoni Defense",
    names: ["Benoni Defense"],
    moves: "d4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5 d6",
    idea: "Unbalanced: White has more space in the centre, Black a queenside majority and an active bishop on g7.",
    white: ["Prepare the e4–e5 break with f4 or Nd2–c4.", "Stop ...b5 with a4."],
    black: ["Fianchetto, castle, put a rook on e8, and play ...a6 and ...b5.", "Use the long diagonal of the bishop on g7."],
  },
  {
    id: "dutch",
    name: "Dutch Defense",
    names: ["Dutch Defense"],
    moves: "d4 f5",
    idea: "Black fights for e4 with the f-pawn, aiming at the kingside. It weakens Black's own king a little.",
    white: ["Fianchetto with g3 and Bg2, play c4, and prepare the e4 break.", "Watch the e5 square if Black builds a stonewall."],
    black: ["Control e4, castle, then attack on the kingside (...Qe8–h5).", "In the stonewall (c6, d5, e6, f5), put a knight on e4."],
    structures: ["stonewall"],
  },
  {
    id: "catalan",
    name: "Catalan Opening",
    names: ["Catalan Opening"],
    moves: "d4 Nf6 c4 e6 g3",
    idea: "A Queen's Gambit with the bishop on g2 pressing down the long diagonal on b7 and d5.",
    white: ["Fianchetto, castle, and win back c4 if Black takes it.", "Pressure the queenside along the long diagonal."],
    black: ["Take on c4 and hold it for a while, or stay solid with ...Be7 and ...c6.", "Free the c8 bishop with ...b6 or ...c5."],
  },
  // Flank
  {
    id: "english",
    name: "English Opening",
    names: ["English Opening"],
    moves: "c4",
    idea: "White fights for d5 from the side. Flexible and often transposes to 1.d4 openings.",
    white: ["Fianchetto with g3 and Bg2, put knights on c3 and f3, and control d5.", "Play on the queenside with b4 and the half-open c-file."],
    black: ["Take the centre with ...e5 (a reversed Sicilian) or mirror with ...c5.", "Or play ...Nf6, ...e6 and ...d5 and treat it like a Queen's Gambit."],
  },
];

/** The plan for the opening with this Lichess name ("Italian Game: Giuoco Pianissimo"), if we have one. */
export function openingPlan(name: string | undefined): OpeningPlan | undefined {
  if (!name) return undefined;
  const matches = (n: string) => name === n || name.startsWith(`${n}:`) || name.startsWith(`${n},`) || name.startsWith(`${n} `);
  return OPENINGS.map((o) => ({ o, len: Math.max(0, ...o.names.filter(matches).map((n) => n.length)) }))
    .filter((x) => x.len > 0)
    .sort((a, b) => b.len - a.len)[0]?.o;
}

export function getOpening(id: string) {
  return OPENINGS.find((o) => o.id === id);
}

export const planOf = (o: OpeningPlan, side: Side) => (side === "w" ? o.white : o.black);

/** "1.e4 e5 2.Nf3 Nc6 3.Bc4" */
export function numbered(moves: string) {
  return moves
    .split(" ")
    .map((m, i) => (i % 2 === 0 ? `${i / 2 + 1}.${m}` : m))
    .join(" ");
}

export const OPENING_GROUPS = ["1.e4 e5", "1.e4, other replies", "1.d4 d5", "1.d4 Nf6", "Other first moves"] as const;

/** The same groups in words, for a player who doesn't read notation yet. */
export const GROUP_WORDS: Record<(typeof OPENING_GROUPS)[number], string> = {
  "1.e4 e5": "Both king’s pawns come out",
  "1.e4, other replies": "King’s pawn, other replies",
  "1.d4 d5": "Both queen’s pawns come out",
  "1.d4 Nf6": "Queen’s pawn against a knight",
  "Other first moves": "Other first moves",
};

export function openingGroup(o: OpeningPlan): (typeof OPENING_GROUPS)[number] {
  const [a, b] = o.moves.split(" ");
  if (a === "e4") return b === "e5" ? "1.e4 e5" : "1.e4, other replies";
  if (a === "d4") return b === "d5" ? "1.d4 d5" : b === "Nf6" ? "1.d4 Nf6" : "Other first moves";
  return "Other first moves";
}
