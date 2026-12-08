import type { GameMeta, Review } from '@lib/types';

// The game the lesson screen teaches from. Held in memory until games are stored on the phone
// (expo-sqlite, later): the review screen sets it, the lesson screen reads it.
let source: { game: GameMeta; review: Review } | null = null;

export function setLessonSource(game: GameMeta, review: Review) {
  source = { game, review };
}

export function getLessonSource() {
  return source;
}
