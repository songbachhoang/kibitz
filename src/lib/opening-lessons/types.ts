import type { Side } from "../types";

/** A move of a lesson line: SAN, why it's played, and "mistake" when the opponent's move is one. */
export type LessonMove = [san: string, note: string, mark?: "mistake"];

export type LessonBranch = {
  id: string;
  /** "The Two Knights". */
  name: string;
  /** One line for the list of replies: what you do about it. */
  hint: string;
  /** From the end of `learn`: the opponent's reply first, then yours, and so on. */
  moves: LessonMove[];
  /** Said on the last position: what you got, and what to play next. */
  goal: string;
};

export type FamousGame = {
  /** "The Evergreen Game"; for a game with no name, "Kasparov's king hunt". */
  name: string;
  white: string;
  black: string;
  event: string;
  year: number;
  result: "1-0" | "0-1" | "1/2-1/2";
  /** SAN, the whole game. */
  moves: string;
  /** Said before the first move: what to watch for. */
  intro: string;
  /** Notes by 1-based ply: play stops at each. */
  notes: Record<number, string>;
  /** The move to find: its 1-based ply, and the question. */
  ask: { ply: number; prompt: string };
  /** Said at the end: how the opening led there. */
  end: string;
  /** Two pages that give the moves; `npm run lessons -- --sources` checks both. */
  sources: [string, string];
};

export type OpeningLesson = {
  /** The opening's id in opening-plans.ts. */
  id: string;
  /** The side you play. */
  side: Side;
  /** The opening from move 1; ends on your move. */
  learn: LessonMove[];
  /** Said once it's built: what the position gives you. */
  learned: string;
  /** The opponent's main replies, the most common first. */
  branches: LessonBranch[];
  /** What to do against anything else: one rule, no line. */
  otherwise: string;
  game: FamousGame;
};
