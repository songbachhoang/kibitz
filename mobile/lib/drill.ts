import { getDeck, setDeck } from '@/lib/store';
import { moveLabel, openingCard } from '@lib/opening-trainer';
import { moveSaid, sanWords } from '@lib/levels';
import { isBook } from '@lib/openings';
import { recordMiss } from '@lib/srs';
import { Chess } from 'chess.js';

export type DrillMiss = { played: string; right: string; book: boolean; message: string };

/**
 * A wrong move in an opening drill. Another book move isn't a mistake, just a different line; a move
 * out of the book puts the position in the review deck (or sends its card back to tomorrow).
 * `words`: moves in words, for a player just starting.
 */
export function recordDrillMiss(miss: { fen: string; lastMove?: string; uci: string; expected: string }, opening: string, words = false): DrillMiss {
  const { fen, lastMove, uci, expected } = miss;
  const ply = (Number(fen.split(' ')[5]) - 1) * 2 + (fen.split(' ')[1] === 'b' ? 1 : 0);
  const san = (u: string) => new Chess(fen).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  const played = san(uci);
  const book = isBook(played.after);
  if (!book) setDeck(recordMiss(getDeck(), openingCard({ fen, lastMove, answer: expected, played: uci, opening }), Date.now()));
  return {
    played: words ? sanWords(played.san) : moveLabel(ply, played.san),
    right: words ? sanWords(san(expected).san) : moveLabel(ply, san(expected).san),
    book,
    message: book ? `${moveSaid(played.san, words)} is fine too, but it’s another line.` : `${moveSaid(played.san, words)} isn’t in the book.`,
  };
}

/**
 * A wrong move while rebuilding an opening lesson from memory. Another book move is fine, just not this
 * lesson's; anything else puts the position in the review deck, with the lesson's reason on it.
 */
export function recordLessonMiss(
  miss: { fen: string; lastMove?: string; uci: string; expected: string },
  right: { label: string; note?: string },
  opening: string,
  words = false
) {
  const { fen, lastMove, uci, expected } = miss;
  const played = new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  if (isBook(played.after)) return { kept: false, message: `${moveSaid(played.san, words)} is played too. This lesson goes another way.` };
  const card = openingCard({ fen, lastMove, answer: expected, played: uci, opening });
  const note = `The lesson's move is ${right.label}.${right.note ? ` ${right.note}` : ''}`;
  setDeck(recordMiss(getDeck(), { ...card, game: `Opening lesson · ${opening}`, note }, Date.now()));
  return { kept: true, message: `${moveSaid(played.san, words)} isn’t the move here.` };
}
