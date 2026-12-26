// The endgame school: 25 endgames every player needs, each with its idea in plain words, a key
// position with the squares that matter, and a start position to play out against Stockfish until
// the goal is reached (a win, or a draw held) or lost. Every position is checked with Stockfish 19
// by `npm run endgames` (scripts/check-endgames.mts): the goal holds with best play from the start,
// and each endgame's tempting wrong move loses it. Up to seven pieces, the same two things are also
// looked up in Lichess's endgame tables, which know the exact result.
//
// Success and failure come from the game state (mate, stalemate, repetition, promotion, material)
// and the engine's evaluation, never from a guess. The thresholds are below, with their reasons.
import type { Chess } from "chess.js";
import type { Engine } from "./uci";

export type EndgameGroup = "Basic mates" | "Pawn endings" | "Rook endings" | "Queens and bishops";
export const ENDGAME_GROUPS: EndgameGroup[] = ["Basic mates", "Pawn endings", "Rook endings", "Queens and bishops"];

export type Color = "w" | "b";

export type Endgame = {
  id: string;
  title: string;
  group: EndgameGroup;
  /** One line for the list. */
  summary: string;
  /** The idea, in plain words. */
  idea: string[];
  /** The key position (the start position unless `fen` is given), with the squares that matter. */
  key: { fen?: string; squares: string[]; caption: string };
  /** Where you play from. You are the side to move. */
  start: string;
  /** Win it, or hold the draw. */
  goal: "win" | "hold";
  /**
   * How a win is reached: checkmate, or a won queen ending (you queen a pawn, or win their last
   * pawn with your queen, and the engine still sees a win). Checkmate always counts.
   */
  win?: "mate" | "queen";
  /**
   * Where a result changes hands in this endgame, when `WIN_CP` doesn't fit: Stockfish can put a sure
   * win with two bishops at +2.4, while a draw there is 0.0.
   */
  winCp?: number;
  /** A tempting first move that throws the result away (checked with Stockfish). */
  mistake?: string;
};

export const ENDGAMES: Endgame[] = [
  // Basic mates
  {
    id: "two-rooks",
    title: "Two rooks against king",
    group: "Basic mates",
    summary: "Climb the ladder: the rooks take turns, and the king is pushed back a rank each time.",
    idea: [
      "Two rooks can mate without their king. One rook guards a rank so the enemy king can't cross it, and the other gives check on the next one, like climbing a ladder.",
      "Start with Ra4: the fourth rank is closed. Then check on the fifth with the other rook, then on the sixth with the first one, until the king runs out of board.",
      "If the king comes next to a rook, don't leave it there. Slide it along its rank to the far side, then carry on climbing.",
    ],
    key: { squares: ["a4", "b5"], caption: "Ra4 closes the fourth rank. The other rook will check on the fifth." },
    start: "8/8/8/4k3/8/8/8/RR4K1 w - - 0 1",
    goal: "win",
    win: "mate",
  },
  {
    id: "queen-mate",
    title: "King and queen against king",
    group: "Basic mates",
    summary: "Box the king in with the queen, then bring your own king to help.",
    idea: [
      "The queen can't mate on its own. Use it to shrink the box the enemy king lives in, a knight's move away from it, until the king is stuck on the edge.",
      "Then stop chasing and walk your king over. With your king in front of theirs, the queen mates on the edge.",
      "Every time you move the queen, check that their king still has a move. If it has none and isn't in check, it's stalemate: a draw.",
    ],
    key: { squares: ["d1", "e1", "e5"], caption: "The queen boxes the king in; your king comes up to help it mate." },
    start: "8/8/8/4k3/8/8/8/3QK3 w - - 0 1",
    goal: "win",
    win: "mate",
    mistake: "d1d6", // Qd6+?? Kxd6 leaves a bare king
  },
  {
    id: "rook-mate",
    title: "King and rook against king",
    group: "Basic mates",
    summary: "Cut the king off with the rook and push it back one line at a time.",
    idea: [
      "The rook cuts the enemy king off along a rank or a file. Your king walks up until the two kings face each other, and the rook checks: the king has to step back one line.",
      "When the kings don't face each other, make a quiet rook move along the line it guards, far from the enemy king, and let it come to you.",
      "From a bad start it takes up to 16 moves. Don't drift: within 50 moves without a capture or a pawn move, it's a draw.",
    ],
    key: { squares: ["a1", "e1", "e5"], caption: "Rook and king together: one cuts off, the other takes away the squares in front." },
    start: "8/8/8/4k3/8/8/8/R3K3 w - - 0 1",
    goal: "win",
    win: "mate",
  },
  {
    id: "two-bishops",
    title: "Two bishops against king",
    group: "Basic mates",
    summary: "Side by side, the bishops make a wall the king can't cross.",
    idea: [
      "Two bishops next to each other cover diagonals that sit side by side, and a king can't get through. Move them forward together and the king has less and less room.",
      "They can't do it alone. Bring your king up early: it takes away the squares the bishops miss.",
      "The mate comes in a corner or right beside one, so push the king that way. Near the end, check that it still has a move when you aren't giving check, or it's stalemate.",
    ],
    key: { fen: "8/8/4k3/8/3BB3/4K3/8/8 w - - 0 1", squares: ["d5", "e5", "f5"], caption: "Bishops side by side: Black's king can't step onto d5, e5 or f5." },
    start: "8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1",
    goal: "win",
    win: "mate",
    winCp: 120,
    mistake: "c1f4", // Bf4+? Kxf4, and one bishop can't mate
  },

  // Pawn endings
  {
    id: "opposition",
    title: "The opposition",
    group: "Pawn endings",
    summary: "Kings face to face with one square between: the side to move has to give way.",
    idea: [
      "When the two kings stand on the same file with one square between them, whoever has to move must step aside. Having the opposition means it's the other side's move.",
      "Here Ke6 faces the Black king, and Black must give way. Your king gets beside the pawn's path and the pawn walks through.",
      "Push the pawn too early and it ends in stalemate or a blocked pawn. The king leads, the pawn follows.",
    ],
    key: { squares: ["d6", "e6", "e8"], caption: "Ke6 takes the opposition: Black has to move and give way." },
    start: "4k3/8/3K4/4P3/8/8/8/8 w - - 0 1",
    goal: "win",
    win: "queen",
    mistake: "e5e6", // e6? Kd8! and it's the drawn opposition the other way round
  },
  {
    id: "key-squares",
    title: "Key squares",
    group: "Pawn endings",
    summary: "Get your king to one of the pawn's key squares and the pawn queens.",
    idea: [
      "Every pawn has key squares. If your king stands on one, the pawn queens whatever the other side does. For a pawn on its second, third or fourth rank they're the three squares two ranks in front of it.",
      "Don't push the pawn first: it isn't going anywhere, and every pawn move gives up a tempo you may need for the opposition. Race your king to a key square.",
      "The e2 pawn's key squares are d4, e4 and f4. Kd4 gets there before Black can stop it.",
    ],
    key: { squares: ["d4", "e4", "f4"], caption: "The key squares of the e2 pawn. Reach one with your king and the pawn queens." },
    start: "8/8/4k3/8/8/2K5/4P3/8 w - - 0 1",
    goal: "win",
    win: "queen",
    mistake: "e2e4", // e4? Kd6 or Ke5 and Black holds the key squares
  },
  {
    id: "king-pawn-draw",
    title: "Holding king and pawn",
    group: "Pawn endings",
    summary: "Stand in front of the pawn and keep the opposition.",
    idea: [
      "Against a lone pawn, put your king in front of it and keep the opposition: when the kings face each other, it should be the attacker who has to move.",
      "Here Ke6 faces the White king. Every time it steps aside, step across to face it again.",
      "When you have to step back, step straight back. Then you can take the opposition again when the king comes forward, and it ends in stalemate or a lost pawn.",
    ],
    key: { squares: ["e4", "e6"], caption: "Ke6 takes the opposition, and the White king can't get in front of the pawn." },
    start: "8/8/3k4/8/4K3/4P3/8/8 b - - 0 1",
    goal: "hold",
    mistake: "d6d7", // Kd7? Kd5 and the king reaches a key square
  },
  {
    id: "square",
    title: "The rule of the square",
    group: "Pawn endings",
    summary: "Can your king catch the pawn? Step into its square.",
    idea: [
      "Draw a square from the pawn to its queening square, as wide as it is tall: here a4, a8, e8 and e4. If your king can step inside it, you catch the pawn.",
      "Your king is on the edge of the square now. Step in, towards the pawn; one step away from it and the pawn runs.",
      "It saves counting moves in every pawn race.",
    ],
    key: { squares: ["a4", "a8", "e8", "e4"], caption: "The a-pawn's square has its corners on a4, a8, e8 and e4. Stay inside it." },
    start: "8/8/8/4k3/P7/8/8/7K b - - 0 1",
    goal: "hold",
    mistake: "e5f5", // Kf5? and the pawn's square is out of reach
  },
  {
    id: "rook-pawn",
    title: "The rook pawn draw",
    group: "Pawn endings",
    summary: "Against an a- or h-pawn, get your king to the corner and it's a draw.",
    idea: [
      "A rook pawn is the weakest pawn there is. If the defending king reaches the corner in front of it, the attacker can't drive it out: it's stalemate or a draw.",
      "Head for c8, b8 and a8 now. Kd7 is the only move that gets there in time.",
      "Even a king in front of the pawn can't force it through: the edge of the board leaves it no room to go round.",
    ],
    key: { squares: ["d7", "c8", "a8"], caption: "Kd7 heads for the corner on a8. Once it gets there, it's a draw." },
    start: "8/8/4k3/1K6/P7/8/8/8 b - - 0 1",
    goal: "hold",
    mistake: "e6d5", // Kd5? goes for the pawn and is a move too slow
  },
  {
    id: "outside-passer",
    title: "The outside passed pawn",
    group: "Pawn endings",
    summary: "A passed pawn far from the others pulls the enemy king away.",
    idea: [
      "A passed pawn far from the other pawns is a decoy. Push it, and the enemy king has to go over and stop it.",
      "While it's away, your king walks into the other side of the board and takes the pawns there. Then one of yours queens.",
      "You don't need to queen the decoy. It has done its job once the king has left.",
    ],
    key: { squares: ["a4", "d5", "g6", "h5"], caption: "The a-pawn will pull Black's king away from the kingside pawns." },
    start: "8/8/6p1/3k3p/P7/3K2PP/8/8 w - - 0 1",
    goal: "win",
    win: "queen",
  },
  {
    id: "breakthrough",
    title: "The breakthrough",
    group: "Pawn endings",
    summary: "Three against three, kings far away: give up two pawns to queen the third.",
    idea: [
      "Three pawns face three, and the kings are too far to help. The side to move breaks through with b6!",
      "If axb6, then c6! and the c-pawn runs. If cxb6, then a6! and the a-pawn runs.",
      "Count it out first: after the sacrifices one pawn is free, and no king can catch it.",
    ],
    key: { squares: ["b5", "b6"], caption: "b6! gives up two pawns to free the third." },
    start: "6k1/ppp5/8/PPP5/8/8/8/6K1 w - - 0 1",
    goal: "win",
    win: "queen",
    mistake: "c5c6", // c6? bxc6 and nothing gets through
  },
  {
    id: "triangulation",
    title: "Triangulation",
    group: "Pawn endings",
    summary: "Take three moves to do the work of two, and hand the move to your opponent.",
    idea: [
      "Your king wants to reach b6 and win the a-pawn, but Black's king on c7 is in the way. If it were Black's move, that king would have to step back and Kb6 would win.",
      "So lose a move. Go round a triangle: c5 to d5, then c4, then back to c5. Black's king can't do the same, because it only has c7, c8, d8 and b8 to move between.",
      "Start with Kd5. If Black steps to d8 while you stand on d5, go straight in with Kd6. If Black's king is on d8 when you're on c4, wait once more with Kd4.",
    ],
    key: { squares: ["c5", "d5", "c4"], caption: "The triangle: d5, c4 and back to c5, this time with Black to move." },
    start: "8/2k5/p1P5/P1K5/8/8/8/8 w - - 0 1",
    goal: "win",
    win: "queen",
    mistake: "c5d4", // Kd4? Kd6 and the c-pawn falls
  },
  {
    id: "trebuchet",
    title: "The trébuchet",
    group: "Pawn endings",
    summary: "Two blocked pawns, two kings attacking: whoever has to move loses.",
    idea: [
      "Two pawns block each other, and each king attacks one while guarding the other. Whoever has to move must let go of their pawn. That position is called the trébuchet.",
      "So arriving first is a mistake. After Kd5? Kf4 it's your move, and you're the one who loses a pawn.",
      "Wait one step away with Kd6. When Black's king goes to f4, Kd5 makes the same position with Black to move. If it goes anywhere else, just take the pawn on e5.",
    ],
    key: { squares: ["d6", "d5", "f4"], caption: "Kd6 waits. Go to d5 only once Black's king is on f4." },
    start: "8/8/2K5/4p3/4P3/6k1/8/8 w - - 0 1",
    goal: "win",
    win: "queen",
    mistake: "c6d5", // Kd5? Kf4 and White is the one to move
  },
  {
    id: "reti",
    title: "Réti's king walk",
    group: "Pawn endings",
    summary: "One king, two jobs: walk down the diagonal and draw a lost-looking race.",
    idea: [
      "It looks hopeless. Your king is two steps behind Black's h-pawn, and Black's king is about to take your pawn on c6.",
      "But a king on the diagonal gets closer to both pawns at once: Kg7, Kf6, Ke5. Every other first move loses.",
      "If Black stops to take your pawn, you're in time to catch the h-pawn. Once the h-pawn reaches h3 you can't catch it any more, so go and help your own pawn queen as well: Ke7 from f6, or Kd6 from e5.",
    ],
    key: { squares: ["g7", "f6", "e5"], caption: "Down the diagonal: each step is closer to the h-pawn and to your own c-pawn." },
    start: "7K/8/k1P5/7p/8/8/8/8 w - - 0 1",
    goal: "hold",
    mistake: "c6c7", // c7? Kb7 and the pawn is lost
  },
  {
    id: "protected-passer",
    title: "The protected passed pawn",
    group: "Pawn endings",
    summary: "A passed pawn guarded by another pawn ties the enemy king down for good.",
    idea: [
      "The b5 pawn is passed and the c4 pawn guards it. Black's king can never take it, and can't wander off either: if it goes too far away, the pawn runs and queens.",
      "Your king has no such worries. Take the g-pawn first, then walk back to the centre and go round Black's king to win the pawn on c5.",
      "Leave the b-pawn where it is. On b6 nothing guards it, and Black's king simply takes it.",
    ],
    key: { squares: ["b5", "c4", "g3"], caption: "c4 guards b5, so Black's king is stuck watching it while yours is free." },
    start: "8/8/3k4/1Pp5/2P5/6p1/8/5K2 w - - 0 1",
    goal: "win",
    win: "queen",
    mistake: "b5b6", // b6? Kc6 and the pawn falls
  },

  // Rook endings
  {
    id: "lucena",
    title: "The Lucena position",
    group: "Rook endings",
    summary: "Build a bridge so your king can walk out in front of the pawn.",
    idea: [
      "Your king is in front of your pawn on the seventh but can't get out: their king cuts it off on one side and their rook checks it on the other.",
      "First push their king one more file away with a check (Rd1+). Then lift your rook to the fourth rank (Rd4): that's building a bridge.",
      "When your king walks out, the checks run out at the fourth rank, where your rook blocks them, and the pawn queens.",
    ],
    key: { squares: ["b8", "b7", "d4"], caption: "Rd1+, then Rd4: the rook will block the checks on the fourth rank." },
    start: "1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1",
    goal: "win",
    win: "queen",
  },
  {
    id: "philidor",
    title: "The Philidor defence",
    group: "Rook endings",
    summary: "Rook on your third rank, then check from behind once the pawn steps up.",
    idea: [
      "Defending rook against rook and pawn: keep your king in front of the pawn and put your rook on your third rank, here the sixth. The White king can't come forward.",
      "When the pawn steps onto that rank, it takes away its own king's shelter. Now swing your rook to the far end and check the king from behind; it has nowhere to hide.",
      "Ra6 is the move now.",
    ],
    key: { squares: ["a6", "e8", "e5"], caption: "Ra6 guards the sixth rank, and the White king can't come in." },
    start: "4k3/7R/8/4PK2/8/8/8/r7 b - - 0 1",
    goal: "hold",
    mistake: "a1a8", // Ra8? Kf6 and the king comes in for a Lucena-type win
  },
  {
    id: "rook-behind",
    title: "Rook behind the passed pawn",
    group: "Rook endings",
    summary: "Put your rook behind the passed pawn, never in front of it.",
    idea: [
      "Rooks belong behind passed pawns. Behind your own, the rook gets more room with every push. In front of it, the rook gets stuck.",
      "Rb1 puts your rook behind the b-pawn. Now Black's rook is tied to the pawn and your king walks up to win it.",
      "The same rule holds in defence: put your rook behind the enemy's passed pawn.",
    ],
    key: { squares: ["b1", "b6", "b7"], caption: "Rb1 goes behind the pawn. Black's rook is stuck in front of it." },
    start: "8/1r4k1/1P6/8/8/3K4/8/7R w - - 0 1",
    goal: "win",
    win: "queen",
    mistake: "h1c1", // Rc1? beside the pawn's path, not behind it: Black's rook gets free
  },
  {
    id: "short-side",
    title: "The short side",
    group: "Rook endings",
    summary: "When your king has to leave the pawn's path, step to the side with less room.",
    idea: [
      "White's king is coming to e6, and yours can't stay in front of the pawn for ever. When it steps aside, it matters which way.",
      "Go to the short side, the one with fewer files: here that's Kf8. Kd8? walks into mate with Rh8.",
      "That leaves the long side free for your rook. From the a-file it's far enough from White's king to keep giving checks from the side.",
    ],
    key: { squares: ["f8", "a1"], caption: "King to the short side, rook to the long side for its checks." },
    start: "4k3/7R/3K4/4P3/8/8/8/4r3 b - - 0 1",
    goal: "hold",
    mistake: "e8d8", // Kd8? Rh8 is mate
  },
  {
    id: "vancura",
    title: "The Vancura defence",
    group: "Rook endings",
    summary: "Against a rook pawn, attack it from the side and never let go.",
    idea: [
      "White's pawn is on a6 with its own rook stuck in front of it. Attack the pawn from the side: with your rook on f6, White's rook can't leave a8 without losing it.",
      "Rf1+ first wins the time to get to f6. If White's king comes over to guard the pawn, check it from the side and go back. If the pawn steps to a7, go behind it with Ra6.",
      "Leave your king on g7. Kf6? takes the very square your rook needs, and White's king gets across in time to help the pawn.",
    ],
    key: { squares: ["f1", "f6", "a6"], caption: "Rf1+, then Rf6: the rook eyes the a6 pawn along the sixth rank." },
    start: "R7/6k1/P7/8/8/5K2/8/r7 b - - 0 1",
    goal: "hold",
    winCp: 150,
    mistake: "g7f6", // Kf6? blocks the rook's square, and Ke4 wins
  },

  // Queens and bishops
  {
    id: "wrong-bishop",
    title: "The wrong bishop",
    group: "Queens and bishops",
    summary: "A rook pawn and the wrong-coloured bishop can't win if your king reaches the corner.",
    idea: [
      "A bishop and a rook pawn can't win when the bishop can't cover the queening square and the defending king gets into that corner.",
      "Here h8 is a dark square and White's bishop runs on light squares: it can never drive your king out of h8.",
      "Run for the corner now, Kf7 or Kf8, then g8 and h8. Once you're there, nothing can move you.",
    ],
    key: { squares: ["h8", "d3", "h5"], caption: "h8 is dark, the bishop light: get your king to the corner." },
    start: "8/4k3/8/5K1P/8/3B4/8/8 b - - 0 1",
    goal: "hold",
    mistake: "e7d6", // Kd6? Kg6 and the king never gets to the corner
  },
  {
    id: "queen-vs-pawn",
    title: "Queen against a pawn on the seventh",
    group: "Queens and bishops",
    summary: "Check until the king blocks its own pawn, then bring your king a step closer.",
    idea: [
      "A queen beats a centre pawn on the seventh, even with your king far away.",
      "Check the king, or pin the pawn, until the king has to stand in front of its own pawn. That blocks the pawn for a move, and your king takes one step closer.",
      "Repeat until your king arrives, then win the pawn.",
    ],
    key: { squares: ["d2", "d1", "a1"], caption: "Each time the king has to step onto d1, your king gets a free move." },
    start: "8/8/8/8/8/8/3pk3/K5Q1 w - - 0 1",
    goal: "win",
    win: "queen",
    mistake: "a1b2", // Kb2? d1=Q and it's queen against queen
  },
  {
    id: "queen-vs-rook-pawn",
    title: "Queen against a rook pawn",
    group: "Queens and bishops",
    summary: "With a rook pawn on the seventh, hide in the corner: it's stalemate.",
    idea: [
      "Against a rook pawn on the seventh the defender has a stalemate trick. In the corner beside the pawn your king has no moves, so the attacker can't take a free move to bring its king closer.",
      "Go to b1 now, and to a1 when you're checked. If White doesn't let you out, it's stalemate.",
      "Against a centre pawn this doesn't work: the queen wins.",
    ],
    key: { squares: ["a1", "b1", "a2"], caption: "In the corner on a1, the king has no moves: White can't come closer without stalemate." },
    start: "8/6Q1/8/6K1/8/8/pk6/8 b - - 0 1",
    goal: "hold",
    mistake: "b2c2", // Kc2? Qa1 and the pawn falls
  },
  {
    id: "queen-vs-bishop-pawn",
    title: "Queen against a bishop pawn",
    group: "Queens and bishops",
    summary: "Pawn on c2 or f2: step into the corner and offer the pawn for stalemate.",
    idea: [
      "With a c- or f-pawn one step from queening there's a second stalemate trick. When the queen checks you on b3, don't step in front of your pawn.",
      "Go to a1. If the queen takes on c2, your king has no moves and it's stalemate. If she checks on a3, step back to b1: your pawn is still ready to queen.",
      "It works because White's king is far away. With that king close by, the queen can still win.",
    ],
    key: { squares: ["a1", "c2"], caption: "In the corner: Qxc2 is stalemate." },
    start: "8/8/8/5K2/8/1Q6/2p5/1k6 b - - 0 1",
    goal: "hold",
    mistake: "b1c1", // Kc1? blocks the pawn, and White's king comes closer
  },
  {
    id: "opposite-bishops",
    title: "Opposite-coloured bishops",
    group: "Queens and bishops",
    summary: "Two pawns down and still a draw: block them on your bishop's colour.",
    idea: [
      "Your bishop runs on light squares and White's on dark ones, so White's bishop can never fight for the squares yours controls. That's why these endings are often drawn, even two pawns down.",
      "Bf7 is the move, and the only one. It attacks d5 and guards e6, so the e-pawn can't step up safely.",
      "If White tries d6+, put your king on e6 or d7. Both are light squares: White's bishop can never drive it away.",
    ],
    key: { squares: ["f7", "d5", "e6"], caption: "From f7 the bishop hits d5 and guards e6: the pawns are stuck." },
    start: "8/4k3/6b1/3PP3/3K4/2B5/8/8 b - - 0 1",
    goal: "hold",
    mistake: "e7d7", // Kd7? e6+ and the pawns roll
  },
];

export const getEndgame = (id: string) => ENDGAMES.find((e) => e.id === id);
export const userSide = (e: Endgame) => e.start.split(" ")[1] as Color;
export const keyFen = (e: Endgame) => e.key.fen ?? e.start;

/** What counts as reaching the goal, in a sentence. */
export function goalText(e: Endgame) {
  const side = userSide(e) === "w" ? "White" : "Black";
  if (e.goal === "hold") {
    return `You play ${side}. Hold the draw: reach a drawn result, or last ${HOLD_MOVES} moves with Stockfish still seeing a draw.`;
  }
  if (e.win === "mate") return `You play ${side}. Win: give checkmate before the fifty-move rule.`;
  const haveQueen = material(e.start)[userSide(e)].includes("q");
  return `You play ${side}. Win: ${haveQueen ? "win their last pawn" : "queen a pawn"} with the win still on the board.`;
}

// --- Judging -------------------------------------------------------------------------------------

/**
 * Where a result changes hands, in centipawns from your side: at +250 or more the engine sees a win
 * for you, at −250 or less a win for the other side, in between a draw.
 *
 * Why 250: in these endgames Stockfish 19 puts a theoretical win at +3.9 or more (the rook endings
 * around +4 to +6.5, pawn and queen endings +6 to +9, or a mate score) and a theoretical draw within
 * ±1.1 (most at 0.00, the wrong bishop at about 1.0 because of the extra pawn). +2.5 sits between
 * the two with more than a pawn's margin on each side. A crossing is confirmed at a deeper search
 * before it counts (`CONFIRM_DEPTH`), so one shallow search can't end your game.
 */
export const WIN_CP = 250;
/** Depth for the engine's replies and the running verdict, and the deeper one that confirms a result. */
export const PLAY_DEPTH = 16;
export const CONFIRM_DEPTH = 22;
/** A defence counts as held after this many of your moves with the engine still seeing a draw. */
export const HOLD_MOVES = 15;

/** An engine score from your side's point of view. */
export type Score = { cp?: number; mate?: number };
export type Over = "checkmate" | "stalemate" | "repetition" | "insufficient" | "fifty-moves";

export type Verdict =
  | { state: "playing" }
  | {
      state: "success" | "failed";
      reason: string;
      /** The verdict rests on the engine's score, so confirm it at `CONFIRM_DEPTH` first. */
      byEval: boolean;
    };

/** Scores come from the side to move (UCI). Flip them to the side you play. */
export function forUser(score: Score, toMove: Color, user: Color): Score {
  if (toMove === user) return score;
  return { cp: score.cp === undefined ? undefined : -score.cp, mate: score.mate === undefined ? undefined : -score.mate };
}

export type Outlook = "winning" | "drawn" | "losing";

/** What the engine's score says about the result, for you. */
export function outlook(s: Score, winCp = WIN_CP): Outlook {
  if (s.mate !== undefined) return s.mate > 0 ? "winning" : "losing";
  const cp = s.cp ?? 0;
  return cp >= winCp ? "winning" : cp <= -winCp ? "losing" : "drawn";
}

/**
 * "+4.4", "−0.2", "mate in 3", "mated in 3", from your side. Stockfish scores endgames it knows are
 * won (king and pawn against king, for one) far beyond anything that means something, so past 20
 * pawns it says ">+20".
 */
export function formatScore(s: Score) {
  if (s.mate !== undefined) return s.mate > 0 ? `mate in ${s.mate}` : `mated in ${-s.mate}`;
  const p = (s.cp ?? 0) / 100;
  if (Math.abs(p) > 20) return p > 0 ? ">+20" : "<−20";
  // Round before choosing the sign, so +0.03 reads "0.0" and not "+0.0".
  const r = Math.round(p * 10) / 10;
  return `${r > 0 ? "+" : r < 0 ? "−" : ""}${Math.abs(r).toFixed(1)}`;
}

/** The game-ending state of a chess.js game, if any (it knows the history, so repetitions count). */
export function overOf(chess: Chess): Over | null {
  if (chess.isCheckmate()) return "checkmate";
  if (chess.isStalemate()) return "stalemate";
  if (chess.isInsufficientMaterial()) return "insufficient";
  if (chess.isThreefoldRepetition()) return "repetition";
  if (chess.isDrawByFiftyMoves()) return "fifty-moves";
  return null;
}

/** Pieces on the board by colour, from a FEN: { w: "kqpp", b: "k" } (lower case, sorted). */
export function material(fen: string): Record<Color, string> {
  const out: Record<Color, string[]> = { w: [], b: [] };
  for (const ch of fen.split(" ")[0]) {
    if (!/[a-z]/i.test(ch)) continue;
    out[ch === ch.toUpperCase() ? "w" : "b"].push(ch.toLowerCase());
  }
  return { w: out.w.sort().join(""), b: out.b.sort().join("") };
}

const DRAWN: Record<Exclude<Over, "checkmate">, string> = {
  stalemate: "Stalemate",
  repetition: "Draw by threefold repetition",
  insufficient: "Draw: there isn't enough material left to mate",
  "fifty-moves": "Draw by the fifty-move rule",
};

export type Position = {
  /** The position after the last move. */
  fen: string;
  /** Who made the last move. */
  mover: Color;
  /** The game state after it (see `overOf`). */
  over: Over | null;
  /** The last move was a promotion. */
  promoted?: boolean;
  /** How many moves you have made so far. */
  userMoves: number;
};

/**
 * The verdict after a move. `score` is the engine's score of `fen` from your side (see `forUser`);
 * leave it out when there isn't one yet, and only the rules (mate, draws) are judged.
 */
export function judge(e: Endgame, p: Position, score?: Score): Verdict {
  const user = userSide(e);
  const userMoved = p.mover === user;
  const them = user === "w" ? "b" : "w";

  if (p.over === "checkmate") {
    // Mating them is a success even in a defence: better than the draw you were holding.
    return userMoved
      ? { state: "success", reason: "Checkmate.", byEval: false }
      : { state: "failed", reason: "Checkmate: you've been mated.", byEval: false };
  }
  if (p.over) {
    const what = DRAWN[p.over];
    return e.goal === "hold"
      ? { state: "success", reason: `${what}. You held the draw.`, byEval: false }
      : { state: "failed", reason: `${what}. The win slipped away.`, byEval: false };
  }
  if (!score) return { state: "playing" };

  const view = outlook(score, e.winCp);
  const said = `Stockfish: ${formatScore(score)}`;
  if (e.goal === "win") {
    if (view !== "winning") {
      return {
        state: "failed",
        reason: view === "drawn" ? `The engine now sees a draw (${said}). The win slipped away.` : `The engine now sees a loss for you (${said}).`,
        byEval: true,
      };
    }
    if (e.win === "queen" && userMoved) {
      const m = material(p.fen);
      const yourQueens = [...m[user]].filter((c) => c === "q").length;
      const theirQueens = [...m[them]].filter((c) => c === "q").length;
      if (yourQueens > theirQueens && (p.promoted || m[them] === "k")) {
        const how = p.promoted ? "You've queened" : "Their last pawn is gone";
        return { state: "success", reason: `${how}, and the engine sees a won queen ending (${said}).`, byEval: true };
      }
    }
    return { state: "playing" };
  }

  // Holding a draw.
  if (view === "losing") return { state: "failed", reason: `The engine now sees a win for your opponent (${said}). The draw slipped away.`, byEval: true };
  if (view === "drawn" && userMoved) {
    const m = material(p.fen);
    if (!m.w.includes("p") && !m.b.includes("p")) {
      return { state: "success", reason: `No pawns are left and the engine sees a draw (${said}). You held it.`, byEval: true };
    }
    if (p.userMoves >= HOLD_MOVES) {
      return { state: "success", reason: `You held for ${p.userMoves} moves and the engine still sees a draw (${said}).`, byEval: true };
    }
  }
  return { state: "playing" };
}

// --- Playing it out ---------------------------------------------------------------------------------

export type Turn = { verdict: Verdict; score?: Score; reply?: string };

const opposite = (c: Color): Color => (c === "w" ? "b" : "w");

/**
 * After your move (already made on `chess`): the verdict, the engine's score from your side and, if
 * the game goes on, the engine's reply. A verdict that rests on the score is searched again at
 * `CONFIRM_DEPTH` before it stands. Shared by the phone and `npm run endgames`.
 */
export async function afterYourMove(e: Endgame, chess: Chess, engine: Pick<Engine, "analyse">, p: { promoted: boolean; userMoves: number }): Promise<Turn> {
  const user = userSide(e);
  const pos: Position = { fen: chess.fen(), mover: user, over: overOf(chess), promoted: p.promoted, userMoves: p.userMoves };
  const byRules = judge(e, pos);
  if (byRules.state !== "playing") return { verdict: byRules };

  const scoreOf = (r: Awaited<ReturnType<Engine["analyse"]>>) => {
    const top = r.lines[0];
    return top ? forUser(top, opposite(user), user) : undefined;
  };
  let r = await engine.analyse(pos.fen, PLAY_DEPTH);
  let score = scoreOf(r);
  let verdict = judge(e, pos, score);
  if (verdict.state !== "playing" && verdict.byEval) {
    r = await engine.analyse(pos.fen, CONFIRM_DEPTH);
    score = scoreOf(r);
    verdict = judge(e, pos, score);
  }
  return { verdict, score, reply: verdict.state === "playing" ? r.best : undefined };
}

/** After the engine's reply (already made on `chess`): only the rules can end the game here. */
export function afterReply(e: Endgame, chess: Chess, userMoves: number): Verdict {
  return judge(e, { fen: chess.fen(), mover: opposite(userSide(e)), over: overOf(chess), userMoves });
}

// --- From a lesson to the endgame that teaches it --------------------------------------------------

type Piece = { type: string; color: Color; file: number; rank: number };

function pieces(fen: string): Piece[] {
  const out: Piece[] = [];
  fen
    .split(" ")[0]
    .split("/")
    .forEach((row, i) => {
      let file = 0;
      for (const ch of row) {
        if (/\d/.test(ch)) file += Number(ch);
        else {
          out.push({ type: ch.toLowerCase(), color: ch === ch.toUpperCase() ? "w" : "b", file, rank: 7 - i });
          file++;
        }
      }
    });
  return out;
}

/** 0 or 1: which colour of square it stands on. */
const shade = (p: { file: number; rank: number }) => (p.file + p.rank) % 2;
/** A pawn's rank counted from its own side, 0-based: 1 = its starting rank, 6 = its seventh. */
const relRank = (p: Piece) => (p.color === "w" ? p.rank : 7 - p.rank);

function isPassed(p: Piece, all: Piece[]) {
  return !all.some(
    (q) =>
      q.type === "p" &&
      q.color !== p.color &&
      Math.abs(q.file - p.file) <= 1 &&
      (p.color === "w" ? q.rank > p.rank : q.rank < p.rank),
  );
}

/**
 * The endgame in the school that clearly matches a position from your game, with `side` to move
 * (you), or undefined. Only exact material patterns match, so a link always fits the position:
 * K+Q v K, K+R v K, K+P v K, rook and pawn against rook, rook endings with one passed pawn,
 * bishop and rook pawn against king, queen against a pawn on the seventh, a pawn ending with an
 * outside passed pawn, two rooks or two bishops against a lone king, two blocked pawns with a king
 * each, and, for the defender only, a rook stuck in front of its rook pawn on the sixth and two
 * connected pawns with opposite-coloured bishops.
 */
export function endgameFor(fen: string, side: Color): Endgame | undefined {
  const all = pieces(fen);
  const m = material(fen);
  const other: Color = side === "w" ? "b" : "w";
  const sig = (c: Color) => m[c];
  const pawns = all.filter((p) => p.type === "p");
  const get = (id: string) => getEndgame(id);

  for (const [strong, weak] of [
    [side, other],
    [other, side],
  ] as const) {
    const s = sig(strong);
    const w = sig(weak);
    const mine = strong === side;
    if (w === "k" && s === "kq") return mine ? get("queen-mate") : undefined;
    if (w === "k" && s === "kr") return mine ? get("rook-mate") : undefined;
    if (w === "k" && s === "krr") return mine ? get("two-rooks") : undefined;
    if (w === "k" && s === "bbk") {
      const [a, b] = all.filter((x) => x.type === "b");
      return mine && shade(a) !== shade(b) ? get("two-bishops") : undefined; // same colour can't mate
    }
    if (w === "k" && s === "kp") {
      const p = pawns[0];
      if (p.file === 0 || p.file === 7) return get("rook-pawn");
      return mine ? get("key-squares") : get("king-pawn-draw");
    }
    if (w === "k" && s === "bkp") {
      const p = pawns[0];
      const bishop = all.find((x) => x.type === "b")!;
      const corner = { file: p.file, rank: strong === "w" ? 7 : 0 };
      const sameColour = shade(bishop) === shade(corner);
      if ((p.file === 0 || p.file === 7) && !sameColour) return get("wrong-bishop");
    }
    if (s === "kq" && w === "kp") {
      const p = pawns[0];
      if (relRank(p) !== 6) continue;
      if (p.file === 0 || p.file === 7) return get("queen-vs-rook-pawn");
      if (p.file !== 2 && p.file !== 5) return get("queen-vs-pawn");
      if (!mine) return get("queen-vs-bishop-pawn"); // a drawing trick, so only for the pawn's side
    }
    if (s === "kpr" && w === "kr") {
      const p = pawns[0];
      const king = all.find((x) => x.type === "k" && x.color === strong)!;
      const defender = all.find((x) => x.type === "k" && x.color === weak)!;
      const ahead = (k: Piece) => k.file === p.file && (strong === "w" ? k.rank > p.rank : k.rank < p.rank);
      if (relRank(p) === 6 && ahead(king)) return get("lucena");
      if (ahead(defender)) return get("philidor");
      const rook = all.find((x) => x.type === "r" && x.color === strong)!;
      if (!mine && (p.file === 0 || p.file === 7) && relRank(p) === 5 && ahead(rook)) return get("vancura");
    }
    if (!mine && s === "bkpp" && w === "bk") {
      const [a, b] = all.filter((x) => x.type === "b");
      if (shade(a) !== shade(b) && Math.abs(pawns[0].file - pawns[1].file) === 1) return get("opposite-bishops");
    }
  }

  // One pawn each, blocking each other, and nothing but kings.
  if (m.w === "kp" && m.b === "kp" && pawns[0].file === pawns[1].file) {
    const [w, b] = pawns[0].color === "w" ? pawns : [pawns[1], pawns[0]];
    if (b.rank === w.rank + 1) return get("trebuchet");
  }

  // Rook endings with one passed pawn on the board.
  if (sig("w").replace(/p/g, "") === "kr" && sig("b").replace(/p/g, "") === "kr" && pawns.length) {
    if (pawns.filter((p) => isPassed(p, all)).length === 1) return get("rook-behind");
  }

  // Pawn endings: a passed pawn at least three files from every other pawn.
  if (sig("w").replace(/p/g, "") === "k" && sig("b").replace(/p/g, "") === "k" && pawns.length >= 3) {
    const outside = pawns.filter((p) => isPassed(p, all) && pawns.every((q) => q === p || Math.abs(q.file - p.file) >= 3));
    if (outside.length === 1) return get("outside-passer");
  }
  return undefined;
}
