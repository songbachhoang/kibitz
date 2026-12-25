// The Start here path for players who are just starting: how the pieces move, check and mate,
// castling and en passant, then the existing pages and the easy puzzle sets that build on them.
// Every task is judged by the rules (chess.js), not the engine, so it is instant and works offline.
import { Chess, type Move } from "chess.js";
import type { EasySet } from "./easy-sets";

/** Take every black pawn with your piece. Black never moves: it is always your turn again. `best` is the
 *  fewest moves it takes, kept here because working it out is slow on a phone (the tests check it). */
export type CollectTask = { kind: "collect"; fen: string; prompt: string; best: number };
/** Play one move that does what the prompt asks. */
export type MoveTask = { kind: "move"; fen: string; prompt: string; goal: Goal; lastMove?: string };
/** Look at the position and pick the right answer. */
export type QuizTask = { kind: "quiz"; fen: string; prompt: string; options: string[]; answer: number; explain: string };
export type Task = CollectTask | MoveTask | QuizTask;

export type Goal = "check" | "mate" | "escape-king" | "escape-block" | "escape-capture" | "castle-k" | "castle-q" | "en-passant" | "promote";

export type BasicsLesson = { id: string; title: string; idea: string; tasks: Task[] };

export type UnitItem =
  | { kind: "lesson"; lesson: BasicsLesson }
  | { kind: "easy"; set: EasySet }
  | { kind: "concept"; id: string }
  | { kind: "endgame"; id: string }
  | { kind: "trap"; id: string }
  /** An opening lesson, done once you've built the opening from memory. */
  | { kind: "opening"; id: string };

export type Unit = { id: string; title: string; summary: string; items: UnitItem[] };

/** An easy puzzle set counts as done for the path after this many solves (of 40). */
export const EASY_SET_DONE = 10;

const collect = (fen: string, best: number, prompt = "Take all the black pawns."): CollectTask => ({ kind: "collect", fen: `${fen} w - - 0 1`, prompt, best });

const PIECE_LESSONS: BasicsLesson[] = [
  {
    id: "rook",
    title: "The rook",
    idea: "The rook moves in straight lines: up, down, left or right, as far as it likes. It can't jump over anything, and it takes by landing on a piece.",
    tasks: [collect("7k/8/p7/8/8/8/8/R6K", 1, "Take the pawn."), collect("7k/8/p3p3/8/8/4p3/8/R6K", 3)],
  },
  {
    id: "bishop",
    title: "The bishop",
    idea: "The bishop moves diagonally, as far as it likes. It stays on squares of one colour all game, so this one can only ever reach the dark squares.",
    tasks: [collect("7k/8/8/6p1/8/8/8/2B4K", 1, "Take the pawn."), collect("7k/4p3/8/6p1/1p6/8/8/2B4K", 3)],
  },
  {
    id: "queen",
    title: "The queen",
    idea: "The queen moves like a rook and a bishop together: any straight line or diagonal, as far as it likes. She is your strongest piece, worth about nine pawns.",
    tasks: [collect("7k/8/8/3p3p/8/8/8/3Q3K", 2), collect("7k/8/8/p2p4/8/8/p7/3Q3K", 3)],
  },
  {
    id: "king",
    title: "The king",
    idea: "The king moves one square in any direction. He can never move onto a square the other side attacks. Kings are never taken: the game ends when one is trapped.",
    tasks: [collect("7k/8/8/8/8/4p3/8/4K3", 2, "Take the pawn."), collect("7k/8/8/8/8/3p1p2/8/4K3", 4)],
  },
  {
    id: "knight",
    title: "The knight",
    idea: "The knight jumps in an L: two squares one way, then one square to the side. It's the only piece that can jump over others.",
    tasks: [collect("7k/8/8/4p3/8/8/8/6NK", 2, "Take the pawn."), collect("7k/8/5p2/8/4p3/8/8/1N5K", 3)],
  },
  {
    id: "pawn",
    title: "The pawn",
    idea: "A pawn moves straight forward one square, or two from its starting square. It never moves backwards, and it takes differently from how it moves: one square diagonally forward.",
    tasks: [collect("7k/8/8/2p5/8/3p4/4P3/7K", 3)],
  },
  {
    id: "promotion",
    title: "Promotion",
    idea: "A pawn that reaches the far side becomes a queen, rook, bishop or knight: you choose, and almost always it's a queen. That's why pawns near the end are so dangerous.",
    tasks: [
      { kind: "move", fen: "7k/3P4/8/8/8/8/8/K7 w - - 0 1", prompt: "Push the pawn to the last row and make a queen.", goal: "promote" },
      { kind: "move", fen: "3r3k/2P5/8/8/8/8/8/K7 w - - 0 1", prompt: "Promote again. This time the pawn can take the rook on its way.", goal: "promote" },
    ],
  },
];

const CHECK_LESSONS: BasicsLesson[] = [
  {
    id: "check",
    title: "Check",
    idea: "When a piece attacks the king, the king is in check. You don't take the king: the other side must get out of check on their very next move.",
    tasks: [
      { kind: "move", fen: "4k3/8/8/8/8/8/8/R3K3 w - - 0 1", prompt: "Give check with the rook.", goal: "check" },
      { kind: "move", fen: "4k3/8/8/8/4N3/8/8/4K3 w - - 0 1", prompt: "Give check with the knight.", goal: "check" },
    ],
  },
  {
    id: "escape",
    title: "Getting out of check",
    idea: "There are three ways out of check: move the king to a safe square, block the attack with a piece, or take the piece that's giving check.",
    tasks: [
      { kind: "move", fen: "r6k/8/8/8/8/8/8/K7 w - - 0 1", prompt: "You're in check from the rook. Move your king out of it.", goal: "escape-king" },
      { kind: "move", fen: "r6k/8/8/8/8/8/1P6/KB6 w - - 0 1", prompt: "Your king has nowhere to go. Block the check.", goal: "escape-block" },
      { kind: "move", fen: "7k/8/8/8/4B3/8/PP6/K6r w - - 0 1", prompt: "Get out of check by taking the piece that gives it.", goal: "escape-capture" },
    ],
  },
  {
    id: "checkmate",
    title: "Checkmate",
    idea: "Checkmate is a check with no way out: the king can't move to safety, nothing can block, and nothing can take the attacker. Checkmate wins the game.",
    tasks: [
      { kind: "move", fen: "6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1", prompt: "Checkmate in one move. The king's own pawns trap him.", goal: "mate" },
      { kind: "move", fen: "7k/8/6K1/8/8/8/8/Q7 w - - 0 1", prompt: "Checkmate with the queen. Your king helps.", goal: "mate" },
      {
        kind: "quiz",
        fen: "7k/6Q1/6K1/8/8/8/8/8 b - - 0 1",
        prompt: "Black to move. Is this checkmate?",
        options: ["Yes, checkmate", "No, Black can escape"],
        answer: 0,
        explain: "The queen gives check and the king can't take her: your king on g6 guards her. Every square around the black king is covered.",
      },
    ],
  },
  {
    id: "stalemate",
    title: "Stalemate",
    idea: "If the side to move is not in check but has no legal move, it's stalemate, and the game is a draw. When you're winning, leave the king a square until you can give mate.",
    tasks: [
      {
        kind: "quiz",
        fen: "7k/5Q2/6K1/8/8/8/8/8 b - - 0 1",
        prompt: "Black to move. What is this?",
        options: ["Checkmate", "Stalemate", "Neither"],
        answer: 1,
        explain: "The black king isn't in check, but every square it could go to is covered. Black has no legal move: a draw.",
      },
      {
        kind: "quiz",
        fen: "7k/8/6K1/8/8/8/8/Q7 b - - 0 1",
        prompt: "Black to move. What is this?",
        options: ["Checkmate", "Stalemate", "Neither"],
        answer: 2,
        explain: "The king isn't in check and can still go to g8, so the game goes on.",
      },
      { kind: "move", fen: "7k/8/6K1/8/8/8/5Q2/8 w - - 0 1", prompt: "Give checkmate, and watch out: one queen move here is stalemate.", goal: "mate" },
    ],
  },
];

const SPECIAL_LESSONS: BasicsLesson[] = [
  {
    id: "castling",
    title: "Castling",
    idea: "Once a game, your king can move two squares towards a rook, and the rook jumps over to the other side of him. It tucks the king away and brings the rook out. You can't castle if either piece has moved, if anything stands between them, or if the king is in check or would pass over an attacked square.",
    tasks: [
      { kind: "move", fen: "r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1", prompt: "Castle on the king's side: move the king two squares to the right.", goal: "castle-k" },
      { kind: "move", fen: "r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1", prompt: "Now castle on the queen's side: two squares to the left.", goal: "castle-q" },
      {
        kind: "quiz",
        fen: "4k3/8/8/8/2b5/8/8/R3K2R w KQ - 0 1",
        prompt: "Can White castle on the king's side here?",
        options: ["Yes", "No"],
        answer: 1,
        explain: "The bishop on c4 attacks f1, the square the king would pass over. Castling queenside is still allowed.",
      },
    ],
  },
  {
    id: "en-passant",
    title: "En passant",
    idea: "When a pawn jumps two squares and lands right beside one of your pawns, your pawn may take it as if it had moved only one. You must do it straight away or the chance is gone.",
    tasks: [
      { kind: "move", fen: "4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1", lastMove: "d7d5", prompt: "Black's pawn just jumped from d7 to d5. Take it en passant.", goal: "en-passant" },
    ],
  },
];

export const LESSONS: BasicsLesson[] = [...PIECE_LESSONS, ...CHECK_LESSONS, ...SPECIAL_LESSONS];

export const UNITS: Unit[] = [
  { id: "pieces", title: "How the pieces move", summary: "Each piece, then promotion.", items: PIECE_LESSONS.map((lesson) => ({ kind: "lesson", lesson })) },
  { id: "check", title: "Check, checkmate, stalemate", summary: "How games are won, and drawn.", items: CHECK_LESSONS.map((lesson) => ({ kind: "lesson", lesson })) },
  { id: "special", title: "Special moves", summary: "Castling and en passant.", items: SPECIAL_LESSONS.map((lesson) => ({ kind: "lesson", lesson })) },
  {
    id: "safe",
    title: "Don't give pieces away",
    summary: "Most early games are lost on pieces left hanging.",
    items: [
      { kind: "concept", id: "loose-pieces" },
      { kind: "concept", id: "counting" },
      { kind: "concept", id: "blunder-check" },
      { kind: "easy", set: "free-piece" },
    ],
  },
  {
    id: "mates",
    title: "Your first checkmates",
    summary: "Spot mates, then force one with a queen or a rook.",
    items: [
      { kind: "easy", set: "mate-in-1" },
      { kind: "easy", set: "mate-in-2" },
      { kind: "endgame", id: "queen-mate" },
      { kind: "endgame", id: "rook-mate" },
    ],
  },
  {
    id: "start",
    title: "A good start",
    summary: "Get your pieces out, castle, dodge the four-move mate, and learn your first opening.",
    items: [
      { kind: "concept", id: "development" },
      { kind: "concept", id: "castle-early" },
      { kind: "trap", id: "scholars-mate" },
      { kind: "opening", id: "italian" },
    ],
  },
];

export const getLesson = (id: string) => LESSONS.find((l) => l.id === id);
export const getUnit = (id: string) => UNITS.find((u) => u.id === id);
/** The unit a lesson belongs to. */
export const unitOf = (lessonId: string) => UNITS.find((u) => u.items.some((i) => i.kind === "lesson" && i.lesson.id === lessonId));
/** The lesson after this one on the path, if the next item is a lesson. */
export function nextLesson(id: string): BasicsLesson | undefined {
  const i = LESSONS.findIndex((l) => l.id === id);
  return i >= 0 ? LESSONS[i + 1] : undefined;
}

// ---- Stars ------------------------------------------------------------------------------------

/** The fewest moves for a lesson's "take the pawns" tasks together; 0 when it has none. */
export const lessonBest = (lesson: BasicsLesson) => lesson.tasks.reduce((n, t) => n + (t.kind === "collect" ? t.best : 0), 0);

/** Stars for a finished lesson: 3 for the shortest way, 2 for one or two moves more, 1 for getting there. 0 when
 *  the moves weren't counted (finished before stars); undefined when the lesson has nothing to count. */
export function lessonStars(lesson: BasicsLesson, moves?: number): number | undefined {
  const best = lessonBest(lesson);
  if (!best) return undefined;
  if (moves === undefined) return 0;
  return moves <= best ? 3 : moves <= best + 2 ? 2 : 1;
}

// ---- Rules ------------------------------------------------------------------------------------

const uciOf = (m: Move) => m.from + m.to + (m.promotion ?? "");

/** The same position with White to move again (and no en passant square): black never moves. */
export function whiteAgain(fen: string) {
  const p = fen.split(" ");
  p[1] = "w";
  p[3] = "-";
  return p.join(" ");
}

export const pawnsLeft = (fen: string) => (fen.split(" ")[0].match(/p/g) ?? []).length;

/** White's legal moves in a collect task: anything but taking the black king (chess.js would allow it). */
export function collectMoves(fen: string): Move[] {
  return new Chess(fen).moves({ verbose: true }).filter((m) => m.captured !== "k");
}

/** The fewest moves that take every pawn, and the first move of one such route (breadth-first). */
export function shortestCollect(fen: string, maxDepth = 10): { moves: number; first?: string } | undefined {
  const start = whiteAgain(fen);
  if (!pawnsLeft(start)) return { moves: 0 };
  const key = (f: string) => f.split(" ")[0];
  const seen = new Set([key(start)]);
  let frontier: { fen: string; first?: string }[] = [{ fen: start }];
  for (let depth = 1; depth <= maxDepth && frontier.length; depth++) {
    const next: typeof frontier = [];
    for (const s of frontier) {
      for (const m of collectMoves(s.fen)) {
        const f = whiteAgain(m.after);
        const first = s.first ?? uciOf(m);
        if (!pawnsLeft(f)) return { moves: depth, first };
        if (seen.has(key(f))) continue;
        seen.add(key(f));
        next.push({ fen: f, first });
      }
    }
    frontier = next;
  }
  return undefined;
}

export type GoalResult = { ok: true } | { ok: false; message: string };

/** Judges one move in a move task. `uci` must be legal in `fen`. */
export function judgeGoal(fen: string, uci: string, goal: Goal): GoalResult {
  const c = new Chess(fen);
  const checker = c.isCheck() ? checkers(fen) : [];
  const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] ?? "q" });
  const no = (message: string): GoalResult => ({ ok: false, message });
  switch (goal) {
    case "check":
      return c.isCheck() ? { ok: true } : no("That doesn't attack the king. Look for a square from where your piece hits it.");
    case "mate":
      if (c.isCheckmate()) return { ok: true };
      if (c.isStalemate()) return no("Stalemate: Black can't move but isn't in check, so it's a draw. Give check instead.");
      return c.isCheck() ? no("Check, but the king can still get out. Find the check with no escape.") : no("That isn't even check. Mate always starts with a check.");
    case "escape-king":
      return m.piece === "k" ? { ok: true } : no("That works too, but this time move the king.");
    case "escape-block":
      return m.piece !== "k" && !checker.includes(m.to) ? { ok: true } : no("Put a piece between the attacker and your king.");
    case "escape-capture":
      return checker.includes(m.to) ? { ok: true } : no("That gets out of check, but this time take the piece that's giving it.");
    case "castle-k":
      return m.isKingsideCastle() ? { ok: true } : no("To castle, move the king two squares towards the rook.");
    case "castle-q":
      return m.isQueensideCastle() ? { ok: true } : no("To castle queenside, move the king two squares to the left.");
    case "en-passant":
      return m.isEnPassant() ? { ok: true } : no("Move your pawn diagonally to the square the black pawn jumped over.");
    case "promote":
      return m.isPromotion() ? { ok: true } : no("Get the pawn to the last row.");
  }
}

/** The squares of the pieces giving check to the side to move. */
function checkers(fen: string): string[] {
  const c = new Chess(fen);
  const us = c.turn();
  const king = c.board().flat().find((p) => p?.type === "k" && p.color === us)!.square;
  return c.attackers(king, us === "w" ? "b" : "w");
}

/** A move that meets the goal, for "Show me". */
export function goalMove(fen: string, goal: Goal): string | undefined {
  return new Chess(fen)
    .moves({ verbose: true })
    .map(uciOf)
    .find((u) => judgeGoal(fen, u, goal).ok);
}
