// What a shared game says: the words and the position on its picture, whose names go out, and the
// position a friend is asked to solve. Drawing it is the phone's job (mobile/components/share-card.tsx).
import { Chess } from "chess.js";
import { winPct } from "./analysis";
import { landing, variantName } from "./chess960";
import { stateOf, swing, type Moment } from "./moments";
import type { Puzzle } from "./practice";
import { packGame, unpackGame } from "./share-link";
import type { GameMeta, MoveClass, Review, Side } from "./types";
import type { EngineLine } from "./uci";

const COLOR: Record<Side, string> = { w: "White", b: "Black" };

/**
 * The game as others see it. In the app you are "You": they get your username (`me`), or your colour.
 * Without names nothing that leads back to the players goes out: no ratings, and no link to the game on
 * its site.
 */
export function forSharing(game: GameMeta, { names, me }: { names: boolean; me?: string }): GameMeta {
  if (!names) return { ...game, id: "", source: "pgn", url: undefined, white: COLOR.w, black: COLOR.b, whiteElo: undefined, blackElo: undefined, you: undefined };
  const name = (s: Side) => {
    const n = s === "w" ? game.white : game.black;
    return game.you === s && n === "You" ? me || COLOR[s] : n;
  };
  return { ...game, white: name("w"), black: name("b") };
}

/** The game's own moves as a PGN to paste elsewhere, without clock times, notes and side lines. */
export const sharedPgn = (game: GameMeta) => unpackGame(packGame(game)).game.pgn;

/** "maya_k beat tomh". */
export function whoWon(g: Pick<GameMeta, "white" | "black" | "result">) {
  if (g.result === "1-0") return `${g.white} beat ${g.black}`;
  if (g.result === "0-1") return `${g.black} beat ${g.white}`;
  return g.result === "1/2-1/2" ? `${g.white} drew with ${g.black}` : `${g.white} vs ${g.black}`;
}

/** Everything on a share picture. */
export type Card = {
  fen: string;
  /** Squares the last move went from and to. */
  last?: [string, string];
  flipped: boolean;
  badge?: { square: string; cls: MoveClass };
  title: string;
  line?: string;
  foot: string;
};

const squares = (fen: string, uci: string): [string, string] => [uci.slice(0, 2), landing(fen, uci)];

/** The game's picture: your best move in it, or how it ended when no move stood out. `game` is as others see it. */
export function gameCard(game: GameMeta, review: Pick<Review, "moves" | "evals" | "opening">, moments: Moment[], side: Side): Card {
  const foot = whoWon(game);
  const flipped = side === "b";
  const best = moments.find((m) => m.kind === "highlight");
  if (best) {
    const last = squares(best.fen, best.played.uci);
    return { fen: review.evals[best.ply].fen, last, flipped, badge: { square: last[1], cls: best.cls }, title: `${best.label}${best.mark}`, line: swing(best), foot };
  }
  const n = review.moves.length;
  const fen = review.evals[n].fen;
  const moves = Math.ceil(n / 2);
  const count = moves === 1 ? "1 move" : `${moves} moves`;
  const title = new Chess(fen).isCheckmate() ? "Checkmate" : game.result === "1/2-1/2" ? "A draw" : count;
  const line = review.opening?.name ?? variantName(game) ?? (title === count ? undefined : count);
  return { fen, last: n ? squares(review.evals[n - 1].fen, review.moves[n - 1].uci) : undefined, flipped, title, line, foot };
}

const STOOD = ["was losing here", "was worse here", "", "was better here", "was winning here"];

/** A moment as a question: the position before the move, and never what was better. `yours`: you played it. */
export function findCard(game: GameMeta, review: Pick<Review, "moves" | "evals">, m: Moment, side: Side, yours: boolean, names: boolean): Card {
  const who = yours ? "I" : COLOR[side];
  const s = stateOf(m.winBefore);
  const line =
    m.kind === "mistake"
      ? `${s === 2 ? `It was about level here and ${who} played` : `${who} ${STOOD[s]} and played`} ${m.label}. What’s better?`
      : m.cls === "brilliant"
        ? `${who} found a sacrifice here. Can you?`
        : `${who} found the only good move here. Can you?`;
  return {
    fen: m.fen,
    last: m.ply > 1 ? squares(review.evals[m.ply - 2].fen, review.moves[m.ply - 2].uci) : undefined,
    flipped: side === "b",
    title: `${COLOR[side]} to move`,
    line,
    foot: names ? `${game.white} vs ${game.black}` : yours ? "From my game" : "From a game",
  };
}

/** How many winning chances (%) a move may cost and still count: the same as in a review's moments. */
const GOOD_ENOUGH = 5;

/** The moves in an engine's lines that are as good as its first. */
export function goodMoves(lines: EngineLine[]): string[] {
  const best = lines[0] && winPct(lines[0]);
  return lines.filter((l) => l.pv[0] && best - winPct(l) < GOOD_ENOUGH).map((l) => l.pv[0]);
}

/**
 * The position from a "find the move" link as a puzzle, once an engine has looked at it: for the `best`
 * move, and quickly at `every` move, so all the good ones count.
 */
export function findPuzzle(id: string, fen: string, lastMove: string | undefined, best: EngineLine[], every: EngineLine[] = []): Puzzle | undefined {
  const [first, ...also] = new Set([...goodMoves(best), ...goodMoves(every)]);
  return first ? { id, fen, lastMove, line: [first], alsoFirst: also } : undefined;
}
