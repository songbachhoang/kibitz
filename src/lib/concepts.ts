// The concept library: short explainers a lesson links to, each with one example on the board and,
// where there's a matching puzzle theme, practice. Tactic examples come from the bundled Lichess
// puzzles (by tag); the positional ones are hand-built and checked by the detectors in the tests.
import type { Theme } from "./positional";

export type ConceptGroup = "Tactics" | "King safety" | "Pawns" | "Pieces" | "Endgames" | "Habits";

export type Concept = {
  id: string;
  title: string;
  group: ConceptGroup;
  /** The lesson theme this explains, and whose puzzles practise it. */
  theme: Theme;
  summary: string;
  body: string[];
  /** How to spot it over the board. */
  spot: string[];
  /** A position to show: a hand-built one, or the easiest bundled puzzle with this Lichess tag. */
  example?: { fen: string; squares?: string[]; caption: string } | { puzzleTag: string; caption: string };
};

export const GROUPS: ConceptGroup[] = ["Tactics", "King safety", "Pawns", "Pieces", "Endgames", "Habits"];

export const CONCEPTS: Concept[] = [
  // Tactics
  {
    id: "loose-pieces",
    title: "Loose pieces drop off",
    group: "Tactics",
    theme: "loose-piece",
    summary: "An undefended piece is a target for every double attack.",
    body: [
      "A piece nothing defends is loose. On its own that's fine, but the moment your opponent attacks it and something else in the same move, one of them falls.",
      "Most tactics in club games start from a loose piece, so the cheapest defence is to have fewer of them.",
    ],
    spot: ["After your opponent moves, list your pieces nothing defends.", "Ask which of them their next move could attack."],
    example: { puzzleTag: "hangingPiece", caption: "Something is left undefended. Take it." },
  },
  {
    id: "forks",
    title: "Forks",
    group: "Tactics",
    theme: "fork",
    summary: "One piece attacks two at once, and only one can be saved.",
    body: [
      "A fork is a double attack by a single piece. Knights are the classic forkers because their jumps are hard to see coming, but queens, pawns and even kings fork too.",
      "The strongest forks include a check: your opponent must answer it, and the other piece falls.",
    ],
    spot: ["Look for two enemy pieces a knight's jump apart from one square.", "Checks first: a check that also attacks something is usually a fork."],
    example: { puzzleTag: "fork", caption: "One move attacks two pieces." },
  },
  {
    id: "pins",
    title: "Pins",
    group: "Tactics",
    theme: "pin",
    summary: "A piece can't move without exposing something worth more behind it.",
    body: [
      "A bishop, rook or queen pins a piece when moving it would expose a more valuable piece behind. Pinned to the king, it can't legally move at all.",
      "A pinned piece is a weak defender. Attack it again, often with a pawn, and it falls.",
    ],
    spot: ["Find enemy pieces standing on a line in front of their king or queen.", "Then pile up on the pinned piece."],
    example: { puzzleTag: "pin", caption: "Use the pin." },
  },
  {
    id: "skewers",
    title: "Skewers",
    group: "Tactics",
    theme: "skewer",
    summary: "A pin in reverse: the valuable piece in front must move, and the one behind falls.",
    body: [
      "Attack a king or queen along a line with another piece behind it. When the front piece steps aside, you take the one behind.",
      "Skewers show up most in endgames, when kings and rooks stand on open lines.",
    ],
    spot: ["Look for an enemy king or queen with another piece behind it on a rank, file or diagonal."],
    example: { puzzleTag: "skewer", caption: "Attack the front piece and win the one behind." },
  },
  {
    id: "discovered-attacks",
    title: "Discovered attacks",
    group: "Tactics",
    theme: "missed-tactic",
    summary: "Move one piece out of the way and the piece behind it attacks.",
    body: [
      "When one of your pieces blocks your own bishop, rook or queen, moving it unleashes an attack. The piece that moves can make its own threat at the same time, so there are two threats in one move.",
      "If the uncovered attack is a check, the moving piece can go almost anywhere, even capture the queen.",
    ],
    spot: ["Find your pieces standing in front of your own long-range pieces.", "Ask what each would attack if the blocker moved."],
    example: { puzzleTag: "discoveredAttack", caption: "Move the blocker with a threat of its own." },
  },
  {
    id: "back-rank",
    title: "The back rank",
    group: "Tactics",
    theme: "back-rank",
    summary: "A castled king behind three unmoved pawns can be mated by one rook.",
    body: [
      "The pawns that protect your king also box it in. If a rook or queen reaches your back rank and nothing can block or take it, it's mate.",
      "One quiet pawn move like h3 (or h6) gives the king a square and ends the danger for good.",
    ],
    spot: ["Is the enemy king stuck behind its pawns?", "Is the last defender of the back rank overloaded?"],
    example: { puzzleTag: "backRankMate", caption: "The king has no square to run to." },
  },
  {
    id: "counting",
    title: "Count before you capture",
    group: "Tactics",
    theme: "bad-trade",
    summary: "A capture is only free when you have more attackers on the square than they have defenders.",
    body: [
      "Count every piece that attacks the square, and every piece that defends it, then play out the captures in your head from the cheapest piece up.",
      "Also count what each piece is worth: winning a pawn and losing a knight on the recapture isn't a win.",
    ],
    spot: ["Attackers vs defenders on the square.", "Cheapest pieces capture first: does the sequence end with you ahead?"],
  },
  {
    id: "remove-the-defender",
    title: "Remove the defender",
    group: "Tactics",
    theme: "bad-trade",
    summary: "Take or chase away the piece holding the position together.",
    body: [
      "Many positions hold only because one piece guards a key square or another piece. Capture it, even at a cost, and what it guarded falls.",
      "Before you trade, ask what that piece was defending, for you and for your opponent.",
    ],
    spot: ["For each enemy piece, ask: what does it defend?", "If the answer is 'something important', look for a way to take it."],
    example: { puzzleTag: "capturingDefender", caption: "Take the defender first." },
  },
  {
    id: "in-between-moves",
    title: "In-between moves",
    group: "Tactics",
    theme: "bad-trade",
    summary: "Before recapturing, look for a stronger move first.",
    body: [
      "Recaptures feel automatic, which is exactly why in-between moves work. A check or a bigger threat played first can change what the trade is worth.",
      "Your opponent can do it too: before starting a trade, check their in-between moves.",
    ],
    spot: ["When a capture is expected, look for checks and threats first.", "Count the trade again after each forcing move."],
    example: { puzzleTag: "intermezzo", caption: "Don't recapture yet." },
  },
  {
    id: "deflection",
    title: "Deflection and decoys",
    group: "Tactics",
    theme: "missed-tactic",
    summary: "Lure a piece away from its job, or onto a bad square.",
    body: [
      "A deflection forces a defender away from what it protects. A decoy (attraction) forces a piece onto a square where it can be hit, often the king into a check or fork.",
      "Both usually cost material first and win more back.",
    ],
    spot: ["Find a defender with one job and attack it.", "Ask which square you'd love the enemy king or queen to be on."],
    example: { puzzleTag: "deflection", caption: "Lure the defender away." },
  },
  {
    id: "trapped-pieces",
    title: "Trapped pieces",
    group: "Tactics",
    theme: "loose-piece",
    summary: "A piece with no safe squares can be won by attacking it.",
    body: [
      "Bishops that grab a pawn on the edge and knights on the rim often end up with no way out. Attack them and they're lost.",
      "Before taking a pawn deep in enemy territory, check how your piece gets back.",
    ],
    spot: ["Count the safe squares of a piece that just went far forward.", "If it's zero, attack it."],
    example: { puzzleTag: "trappedPiece", caption: "The piece has nowhere to go." },
  },

  // King safety
  {
    id: "castle-early",
    title: "Castle early",
    group: "King safety",
    theme: "development",
    summary: "The king in the centre gets hit when the centre opens.",
    body: [
      "Castling tucks your king behind pawns and connects your rooks in one move. In the opening, aim to castle within the first ten moves.",
      "If you can't castle, keep the centre closed until you can.",
    ],
    spot: ["Is your king still in the centre with files opening around it?", "Can your opponent stop you from castling with one check?"],
    example: {
      fen: "r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 5 4",
      squares: ["g1", "f1"],
      caption: "White has castled on move 4: king safe, rook ready.",
    },
  },
  {
    id: "pawn-shield",
    title: "The pawn shield",
    group: "King safety",
    theme: "king-safety",
    summary: "The pawns in front of your castled king are its armour. Push them and the holes stay.",
    body: [
      "Three pawns on f2, g2 and h2 (or f7, g7, h7) guard every square in front of the king. Each push leaves a square no pawn can guard again.",
      "Push them only with a plan, usually your own attack, and never just to chase a piece.",
    ],
    spot: ["Before pushing a pawn in front of your king, name the square it stops guarding."],
    example: {
      fen: "r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P1P1/2NP1N1P/PPP2P2/R1BQ1RK1 b - - 0 8",
      squares: ["g4", "h3", "f3"],
      caption: "White pushed g4 and h3: the squares around the king are now open to Black's pieces.",
    },
  },
  {
    id: "open-files-king",
    title: "Open files near the king",
    group: "King safety",
    theme: "king-safety",
    summary: "A file with no pawn of yours next to your king is a highway for enemy rooks.",
    body: [
      "Once a pawn in front of your king is traded off, enemy rooks and queens can use that file to reach your king.",
      "Put your own rook on that file first, or close it with a piece.",
    ],
    spot: ["Which files next to each king have lost their pawn?"],
    example: {
      fen: "r4rk1/ppp2ppp/2n5/3q4/3P4/2P2N2/PP3P1P/R2Q1RK1 b - - 0 15",
      squares: ["g1", "g2"],
      caption: "The g-file in front of White's king has no pawn: a target for Black's rooks.",
    },
  },
  {
    id: "attack-the-king",
    title: "Attacking the king",
    group: "King safety",
    theme: "king-attack",
    summary: "Attack with more pieces than they defend with.",
    body: [
      "A king attack works when you bring more attackers to the king than your opponent has defenders there. Count both sides before you sacrifice.",
      "The f2 and f7 squares are guarded only by the king at the start, which is why so many early attacks hit them.",
    ],
    spot: ["Count your pieces aimed at the king and their defenders.", "Look for checks that drag the king into the open."],
    example: { puzzleTag: "kingsideAttack", caption: "Break through to the king." },
  },

  // Pawns
  {
    id: "isolated-pawn",
    title: "The isolated pawn",
    group: "Pawns",
    theme: "pawns",
    summary: "A pawn with no pawns on the files beside it must be guarded by pieces.",
    body: [
      "An isolated pawn can't be protected by another pawn, and the square in front of it is a perfect home for an enemy piece.",
      "It also gives its owner open files and active pieces. Play for an attack while the pieces are on; in the endgame it's usually just weak.",
    ],
    spot: ["A pawn with empty files on both sides.", "Blockade the square in front of it, then attack it."],
    example: {
      fen: "r1bq1rk1/pp2bppp/2n1pn2/8/3P4/2NB1N2/PP3PPP/R1BQ1RK1 w - - 0 10",
      squares: ["d4", "d5"],
      caption: "White's d4 pawn is isolated. d5, the square in front of it, is ideal for a Black knight.",
    },
  },
  {
    id: "doubled-pawns",
    title: "Doubled pawns",
    group: "Pawns",
    theme: "pawns",
    summary: "Two pawns on one file can't protect each other.",
    body: [
      "After a capture toward the centre you sometimes end up with two pawns on the same file. They cover fewer squares and are slow in the endgame.",
      "They're not always bad: the capture often opens a file for your rook.",
    ],
    spot: ["Before recapturing with a pawn, see which file it lands on and what opens up."],
    example: {
      fen: "r1bqk2r/pppp1ppp/2n2n2/4p3/4P3/2PP4/P1P2PPP/R1BQKBNR b KQkq - 0 5",
      squares: ["c2", "c3"],
      caption: "White's pawns on c2 and c3 are doubled.",
    },
  },
  {
    id: "passed-pawns",
    title: "Passed pawns",
    group: "Pawns",
    theme: "pawns",
    summary: "A pawn no enemy pawn can stop must be pushed, or blockaded.",
    body: [
      "A passed pawn has no enemy pawns in front of it or on the files beside it. Every trade makes it stronger, because fewer pieces are left to stop it.",
      "Defending against one? Blockade it with a piece, ideally a knight, on the square in front.",
    ],
    spot: ["Count the passed pawns on both sides before each trade."],
    example: { fen: "8/5pk1/6p1/1P5p/7P/6P1/5PK1/8 w - - 0 40", squares: ["b5"], caption: "White's b-pawn is passed: no Black pawn can stop it." },
  },
  {
    id: "pawn-races",
    title: "Pawns that promote",
    group: "Pawns",
    theme: "pawns",
    summary: "An advanced pawn is worth more than its value. Count the moves to the eighth rank.",
    body: [
      "A pawn on the sixth or seventh rank ties down pieces and often wins outright with one sacrifice to clear its path.",
      "In races, count moves exactly, including checks that gain time.",
    ],
    spot: ["How many moves until each passed pawn promotes?", "What stops it, and can that piece be removed?"],
    example: { puzzleTag: "advancedPawn", caption: "Push the pawn home." },
  },

  // Pieces
  {
    id: "development",
    title: "Develop your pieces",
    group: "Pieces",
    theme: "development",
    summary: "Knights and bishops out first, then castle, then the rest.",
    body: [
      "Every opening move should bring a new piece into play or fight for the centre. Moving the same piece twice, or the queen early, gives your opponent free moves.",
      "Count your developed pieces against your opponent's. Being two behind is already a problem.",
    ],
    spot: ["How many minor pieces are still on their starting squares, for each side?"],
    example: {
      fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5Q2/PPPP1PPP/RNB1KBNR b KQkq - 3 3",
      squares: ["f3"],
      caption: "White's queen came out early, and all four of White's knights and bishops are still at home.",
    },
  },
  {
    id: "outposts",
    title: "Outposts",
    group: "Pieces",
    theme: "activity",
    summary: "A square in the enemy half that no enemy pawn can attack: perfect for a knight.",
    body: [
      "A knight on an outpost, defended by a pawn, can't be chased away. It's often worth as much as a rook there.",
      "Make outposts by trading off the pawn that could attack the square.",
    ],
    spot: ["Find squares on the 4th to 6th rank that no enemy pawn can ever attack."],
    example: {
      fen: "r2q1rk1/pp2bppp/3p1n2/3N4/4P3/8/PPP2PPP/R2Q1RK1 b - - 0 14",
      squares: ["d5"],
      caption: "The knight on d5 is backed by the e4 pawn, and no Black pawn can chase it.",
    },
  },
  {
    id: "open-files",
    title: "Rooks on open files",
    group: "Pieces",
    theme: "activity",
    summary: "Rooks belong on files without pawns.",
    body: [
      "A rook behind its own pawns does nothing. On an open file it controls the whole file and can reach the seventh rank.",
      "The first rook to an open file usually owns it. Double your rooks there to make it stick.",
    ],
    spot: ["Which files have no pawns? Is a rook on each of them?"],
    example: {
      fen: "r4rk1/pp3ppp/2n1pn2/8/3P4/2N2N2/PP3PPP/2R2RK1 w - - 0 15",
      squares: ["c1"],
      caption: "White's rook already sits on the open c-file. Black's rooks are still behind pawns.",
    },
  },
  {
    id: "bishop-pair",
    title: "The bishop pair",
    group: "Pieces",
    theme: "activity",
    summary: "Two bishops cover both colours and grow stronger as the board opens.",
    body: [
      "Keeping both bishops is a small, lasting edge, especially once pawns come off and diagonals open.",
      "Don't trade a bishop for a knight without a reason.",
    ],
    spot: ["Who has both bishops? Open the position if it's you."],
    example: {
      fen: "r2qk2r/ppp2ppp/2n1pn2/3p4/2PP4/2N1PN2/PP1B1PPP/R2QKB1R w KQkq - 0 7",
      squares: ["d2", "f1"],
      caption: "White kept both bishops; Black has traded both of theirs.",
    },
  },
  {
    id: "worst-piece",
    title: "Improve your worst piece",
    group: "Pieces",
    theme: "activity",
    summary: "When there's nothing to calculate, find your least active piece and give it a job.",
    body: [
      "Quiet positions are decided by who has more active pieces. A bishop blocked by its own pawns or a knight on the edge plays like a piece down.",
      "Ask which piece does the least, and where it would be best.",
    ],
    spot: ["Count each piece's safe moves. The lowest one is your next move's target."],
    example: { puzzleTag: "quietMove", caption: "A quiet move that improves a piece wins here." },
  },

  // Endgames
  {
    id: "active-king",
    title: "The king is a fighter in the endgame",
    group: "Endgames",
    theme: "endgame-king",
    summary: "Once the queens come off, walk your king to the centre.",
    body: [
      "In the middlegame the king hides. In the endgame there are too few pieces to mate it, and it's worth about three pawns as an attacker and defender.",
      "The side whose king gets to the centre first usually wins pawn endgames.",
    ],
    spot: ["Queens off? Count the moves each king needs to reach the centre."],
    example: { fen: "8/5p2/8/4k3/8/5P2/8/7K w - - 0 45", squares: ["e5", "h1"], caption: "Black's king is in the centre; White's is stuck in the corner." },
  },
  {
    id: "opposition",
    title: "The opposition",
    group: "Endgames",
    theme: "endgame-king",
    summary: "Kings facing each other with one square between: the side NOT to move holds.",
    body: [
      "When kings stand on the same file two squares apart, the side to move must give way. That decides most king-and-pawn endgames.",
      "Take the opposition to stop the enemy king, or to push yours past it.",
    ],
    spot: ["Kings on one file, one square apart, and the other side to move: you have the opposition."],
    example: { fen: "8/8/8/3k4/8/3K4/3P4/8 w - - 0 1", squares: ["d3", "d5"], caption: "White to move must give way. With Black to move, White would win." },
  },
  {
    id: "rule-of-the-square",
    title: "The rule of the square",
    group: "Endgames",
    theme: "endgame-king",
    summary: "Can the king catch the pawn? Draw the square from the pawn to its promotion rank.",
    body: [
      "Draw a square from the pawn to the eighth rank, as wide as it is tall. If the defending king can step into it, it catches the pawn.",
      "It saves counting moves in pawn races.",
    ],
    spot: ["Picture the square. Is the king inside it, with its move to come?"],
    example: { fen: "8/8/8/1k4P1/8/8/8/6K1 b - - 0 1", squares: ["g5", "b5"], caption: "The Black king can't step into the g-pawn's square: the pawn promotes." },
  },
  {
    id: "rook-behind-passer",
    title: "Rooks behind passed pawns",
    group: "Endgames",
    theme: "pawns",
    summary: "Put your rook behind the passed pawn, yours or theirs.",
    body: [
      "Behind its own passed pawn, a rook gets more active with every push. Behind the enemy's, it attacks the pawn more strongly the further the pawn goes.",
      "In front of the pawn, the rook gets stuck.",
    ],
    spot: ["Is there a passed pawn? Is each rook behind it?"],
    example: { fen: "r7/5k2/8/P7/8/8/6K1/R7 w - - 0 50", squares: ["a1", "a5"], caption: "White's rook is behind the a-pawn; Black's is stuck in front of it." },
  },

  // Habits
  {
    id: "checks-captures-threats",
    title: "Checks, captures, threats",
    group: "Habits",
    theme: "missed-tactic",
    summary: "Every move, look at the forcing moves first, for both sides.",
    body: [
      "Forcing moves limit your opponent's answers, so they're where tactics hide. Look at every check, then every capture, then every threat.",
      "Do it for your opponent too: what would they play if it were their move?",
    ],
    spot: ["List checks, captures and threats before choosing a move."],
    example: { puzzleTag: "attraction", caption: "Look at the forcing moves first." },
  },
  {
    id: "opponents-plan",
    title: "What does your opponent want?",
    group: "Habits",
    theme: "prophylaxis",
    summary: "Before each quiet move, find your opponent's best idea and stop it.",
    body: [
      "Strong players ask, after every enemy move: why did they play that, and what do they want next? Then they stop it before it happens.",
      "A quiet defensive move that kills a threat often beats an attacking move that ignores it.",
    ],
    spot: ["After their move, name the threat it creates.", "If you were them, what would you play next?"],
    example: { puzzleTag: "defensiveMove", caption: "Find the defence first." },
  },
  {
    id: "blunder-check",
    title: "The blunder check",
    group: "Habits",
    theme: "loose-piece",
    summary: "Before you let go of the piece, check what your move leaves behind.",
    body: [
      "Most lost games turn on one move that left something undefended. A ten-second check before moving catches most of them.",
      "Ask: what does this move stop defending, and what are their checks and captures after it?",
    ],
    spot: ["What did the moving piece defend?", "What are the opponent's forcing replies?"],
  },
];

/** The concept a lesson on each theme links to. */
const FOR_THEME: Record<Theme, string> = {
  "loose-piece": "loose-pieces",
  fork: "forks",
  pin: "pins",
  skewer: "skewers",
  "back-rank": "back-rank",
  "king-attack": "attack-the-king",
  "missed-tactic": "checks-captures-threats",
  "bad-trade": "counting",
  "king-safety": "pawn-shield",
  pawns: "passed-pawns",
  activity: "worst-piece",
  development: "development",
  "endgame-king": "active-king",
  prophylaxis: "opponents-plan",
};

export function conceptFor(theme: Theme): Concept {
  return getConcept(FOR_THEME[theme])!;
}

export function getConcept(id: string) {
  return CONCEPTS.find((c) => c.id === id);
}
