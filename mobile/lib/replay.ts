import { useStore } from '@/lib/use-store';
import { markDone } from '@/lib/activity';
import { useLevel } from '@/lib/level';
import { isSample, type MyGame } from '@/lib/my-games';
import { getDeck, getGames, setDeck, setGames, useGames } from '@/lib/store';
import { buildLesson, type Lesson } from '@lib/lesson';
import { reviewMoments, type Moment } from '@lib/moments';
import { openReview, recordMoment, summarize } from '@lib/pattern';
import { plainText } from '@lib/plain';
import { fromTurningPoint, type Puzzle } from '@lib/practice';
import { addCards, newCard, type Grade } from '@lib/srs';
import { REVIEWED } from '@lib/today';
import { nobodys } from '@lib/tree';
import type { Review, Side } from '@lib/types';
import * as React from 'react';

// What the review's screens share: whose side it's told from, its moments, and how each went when you
// replayed it. Your games keep that on the phone (it also feeds "your pattern" and Today's 3); for a
// sample game it lasts until the app closes.

type Tried = Record<number, Grade>;
const NONE: Tried = {};

const picked = new Map<string, Side>();
/** The side a shared game was sent from. Unlike a side you pick, it doesn't make the game yours. */
const sentFrom = new Map<string, Side>();
const sampleTried = new Map<string, Tried>();
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const changed = () => listeners.forEach((l) => l());

export type Replay = {
  game: MyGame;
  review: Review;
  side: Side;
  lesson: Lesson;
  moments: Moment[];
  tried: Tried;
  beginner: boolean;
  /** A sample game, or one that isn't yours: nothing is kept from it. */
  sample: boolean;
};

/** The side a game with no side of yours is told from (a sample game); your own games keep theirs. */
export function pickSide(id: string, side: Side) {
  picked.set(id, side);
  sampleTried.delete(id);
  changed();
}

/** A game from a link opens from its sender's side, until you pick another. */
export const tellFrom = (id: string, side: Side) => void sentFrom.set(id, side);

export function useReplay(game: MyGame, review: Review | undefined): Replay | null {
  const beginner = useLevel() === 'beginner';
  const choice = useStore(subscribe, () => picked.get(game.id));
  const kept = useStore(subscribe, () => sampleTried.get(game.id));
  const saved = useGames().find((g) => g.gameId === game.id)?.tried;
  // A board nobody played and a friend's game are never yours; a pasted game is once you've said who you were.
  const sample = isSample(game.id) || nobodys(game) || (!game.side && !choice);
  // Your side; otherwise the sender's, or the side that lost, which has the most to look at.
  const side = game.side ?? choice ?? sentFrom.get(game.id) ?? (game.result === '1-0' ? 'b' : 'w');
  const told = React.useMemo(() => {
    if (!review) return null;
    const lesson = buildLesson(review, side, game.result);
    return { game, review, side, lesson, moments: reviewMoments(review, lesson, beginner), beginner, sample };
  }, [game, review, side, beginner, sample]);
  const tried = (sample ? kept : saved) ?? NONE;
  return React.useMemo(() => told && { ...told, tried }, [told, tried]);
}

/** A game of yours was reviewed without opening it: it counts the same, and its moments still wait to be replayed. */
export function noteReviewed(game: MyGame, review: Review, beginner: boolean) {
  if (!game.side) return;
  const lesson = buildLesson(review, game.side, game.result);
  noteReview({ game, review, side: game.side, lesson, moments: reviewMoments(review, lesson, beginner), beginner, tried: NONE, sample: false });
}

const plies = (r: Replay) => r.moments.map((m) => m.ply);

/** The review was opened: it counts toward your pattern from now on. */
export function noteReview(r: Replay) {
  if (r.sample) return;
  const list = getGames();
  const next = openReview(list, summarize(r.game.id, r.game.endTime, r.lesson, r.review), plies(r));
  if (next === list) return;
  setGames(next);
  markDone(REVIEWED);
}

export const momentPuzzle = (r: Replay, m: Moment): Puzzle | null =>
  fromTurningPoint(`${r.game.id}:${r.side}:${m.ply}`, m, r.review.evals[m.ply - 1], r.review.moves[m.ply - 2]?.uci);

/** A moment was replayed. The mistakes go into the review deck, on a schedule set by how this went. */
export function noteMoment(r: Replay, m: Moment, grade: Grade) {
  if (r.sample) {
    sampleTried.set(r.game.id, { ...sampleTried.get(r.game.id), [m.ply]: grade });
    changed();
    return;
  }
  setGames(recordMoment(getGames(), r.game.id, m.ply, grade, plies(r)));
  const puzzle = momentPuzzle(r, m);
  if (m.kind !== 'mistake' || !puzzle) return;
  const card = newCard(
    { id: puzzle.id, puzzle, label: `${m.label}${m.mark}`, game: `${r.game.white} vs ${r.game.black}`, note: m.plain ? plainText(m.plain) : m.note, theme: m.theme },
    grade,
    Date.now()
  );
  setDeck(addCards(getDeck(), [card]));
}
