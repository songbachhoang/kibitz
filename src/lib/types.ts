import type { Theme } from "./positional";

/** "matewise": played in the app, against a bot or on your own. */
export type Source = "chesscom" | "lichess" | "pgn" | "matewise";
export type Side = "w" | "b";

/** A game as it arrives from an import, before any review. */
export type GameMeta = {
  id: string;
  source: Source;
  url?: string;
  pgn: string;
  white: string;
  black: string;
  whiteElo?: number;
  blackElo?: number;
  result: string; // "1-0" | "0-1" | "1/2-1/2" | "*"
  endTime: number; // ms epoch
  timeClass?: string; // bullet | blitz | rapid | classical | daily
  opening?: string;
  /** Missing for ordinary chess. */
  variant?: "chess960";
  /** Your side, for a game played in the app. Elsewhere it comes from your username. */
  you?: Side;
  /** What a game played in the app was started from ("Italian Game"). */
  from?: string;
  /** Help you had in a game played in the app ("1 hint"). */
  help?: string;
  /** Opened from someone's link. */
  shared?: true;
};

/** Engine view of one position, always from White's point of view. */
export type PositionEval = {
  fen: string;
  cp?: number; // centipawns, White POV
  mate?: number; // moves to mate, + for White, - for Black
  best?: string; // best move in UCI
  pv: string[]; // principal variation (UCI) from this position
  second?: { cp?: number; mate?: number; move: string }; // MultiPV line 2
  depth: number;
};

export type MoveClass =
  | "book"
  | "brilliant"
  | "great"
  | "best"
  | "excellent"
  | "good"
  | "inaccuracy"
  | "mistake"
  | "blunder";

export type MoveReview = {
  ply: number; // 1-based ply index
  san: string;
  uci: string;
  color: Side;
  cls: MoveClass;
  winBefore: number; // mover's win % before the move
  winAfter: number; // mover's win % after the move
  loss: number; // win % points lost
  accuracy: number; // 0..100
  bestSan?: string;
  explanation?: string;
  /** The first part of a flagged move's note: what it did wrong. */
  problem?: string;
  theme?: Theme; // lesson theme of an inaccuracy, mistake or blunder
  phase: "opening" | "middlegame" | "endgame";
};

export type FixResult = {
  ply: number;
  outcome: "first-try" | "solved" | "revealed";
  at: number;
};

export type Review = {
  depth: number;
  recheckDepth?: number; // flagged moves were re-searched this deep
  bookPlies?: number; // the first N plies follow opening theory
  opening?: { eco: string; name: string };
  evals: PositionEval[]; // length = plies + 1
  /** Per flagged ply: the position before it with the other side to move, searched (their threat). */
  threats?: Record<number, PositionEval>;
  /** Version of the notes in `moves` (see NOTES_VERSION); missing on reviews from before notes v2. */
  notes?: number;
  moves: MoveReview[];
  accuracy: { w: number | null; b: number | null }; // null when that side made no moves
  /** How `accuracy` was counted (see ACCURACY_VERSION); missing on reviews from before version 2. */
  accuracyVersion?: number;
  analysedAt: number;
};

export type StoredGame = GameMeta & {
  userColor?: Side;
  review?: Review;
  fixes?: FixResult[];
};
