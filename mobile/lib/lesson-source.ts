import type { GameMeta, Review, Side } from '@lib/types';

// The game the lesson screen teaches from: the game screen (or Engine check) sets it, the lesson
// screen reads it. `side` is yours when the game came from your username.
let source: { game: GameMeta; review: Review; side?: Side } | null = null;

export function setLessonSource(game: GameMeta, review: Review, side?: Side) {
  source = { game, review, side };
}

export function getLessonSource() {
  return source;
}
