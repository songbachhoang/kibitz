import { findGame, getGame, isSample, putGame } from '@/lib/my-games';
import { boardOfGame, emptyBoard, fromPgn, madeHere, readFen, sameMainLine, toPgn, toSaved, type Board } from '@lib/tree';
import type { GameMeta, Side } from '@lib/types';
import Storage from 'expo-sqlite/kv-store';

// The board where you move both sides. Nothing joins your games until you save it, but what's on the
// board is kept, so "Both sides" opens where you left it.

const KEY = 'matewise:board';
const LIVE = 'matewise:board-live';

export type OpenBoard = { game?: string; ply?: string; side?: string; fen?: string };

/** What the screen opens on: a position of a game, a position, or the board you left. Undefined when that game is gone. */
export function openBoard({ game, ply, side, fen }: OpenBoard): Board | undefined {
  if (game) {
    const g = findGame(game);
    return g && boardOfGame(g, Number(ply) || 0, side as Side | undefined);
  }
  if (fen) return { ...emptyBoard(readFen(fen)), flipped: side === 'b' };
  try {
    const b = (JSON.parse(Storage.getItemSync(KEY) ?? 'null') as Board | null) ?? emptyBoard();
    // Its game may have been taken out since.
    return b.game && !getGame(b.game.id) ? { ...b, game: undefined } : b;
  } catch {
    return emptyBoard();
  }
}

/** Whether the board "Both sides" would open on has moves that aren't saved. */
export function hasUnsaved() {
  const b = openBoard({});
  return !!b && b.tree.kids.length > 0 && !isSaved(b);
}

export function keepBoard(b: Board) {
  Storage.setItemSync(KEY, JSON.stringify(b));
}

/** Puts the board in your games. Throws with a readable message when it can't. */
export function saveBoard(b: Board): GameMeta {
  const now = Date.now();
  let game = toSaved(b, now);
  // A sample game with your side lines is a game of its own: the sample stays as it was. So is one of
  // your games pasted again and played on: the real one keeps its moves and its review.
  const old = getGame(game.id);
  if (isSample(game.id) || (old && !madeHere(old) && !sameMainLine(old.pgn, game.pgn)))
    game = { ...game, id: `board-${now.toString(36)}`, source: 'matewise', endTime: now, from: 'Both sides' };
  putGame(game);
  return game;
}

/** Whether everything on the board is in the game it was saved as. */
export const isSaved = (b: Board) => !!b.game && toPgn(b.tree) === toPgn(fromPgn(b.game.pgn).tree);

export const getLive = () => Storage.getItemSync(LIVE) !== 'off';
export const setLive = (on: boolean) => Storage.setItemSync(LIVE, on ? 'on' : 'off');
