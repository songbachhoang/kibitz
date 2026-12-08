// The beginners' puzzle sets: easier than the practice themes (rated 400–900 on Lichess), each about
// one thing. The puzzles are made by scripts/make-easy-puzzles.mts.
import bank from "./easy-puzzles.generated.json";
import { fromLichess, type Puzzle } from "./practice";

export type EasySet = "mate-in-1" | "free-piece" | "mate-in-2";

export const EASY_SETS: Record<EasySet, { title: string; goal: string; tip: string; concept: string }> = {
  "mate-in-1": {
    title: "Mate in one",
    goal: "Find the move that checkmates.",
    tip: "Look at every check you have. For each one, ask where the king can go, what can block, and what can take the checking piece. If the answer is nothing, it's mate.",
    concept: "back-rank",
  },
  "free-piece": {
    title: "Take the free piece",
    goal: "Your opponent left something undefended. Take it.",
    tip: "Before every move, look at what you can capture. A piece nobody defends is free: take it, unless your opponent then has a mate or wins something bigger.",
    concept: "loose-pieces",
  },
  "mate-in-2": {
    title: "Mate in two",
    goal: "Checkmate in two moves. Your first move usually gives check.",
    tip: "Try the checks first, and after each one, look at every reply your opponent has. Mate in two works when every reply leaves a mate.",
    concept: "checks-captures-threats",
  },
};

type Raw = { id: string; fen: string; moves: string; rating: number; set: EasySet };
const raw = bank.puzzles as Raw[];

/** A set's puzzles, easiest first. */
export function easyPuzzles(set: EasySet): Puzzle[] {
  return raw
    .filter((p) => p.set === set)
    .sort((a, b) => a.rating - b.rating)
    .map(fromLichess);
}

export const isEasySet = (s: string): s is EasySet => Object.hasOwn(EASY_SETS, s);
