import type { MoveReview } from '@lib/types';

/** Badge background per move label, shared by the review screens. */
export const MOVE_BADGE: Record<MoveReview['cls'], string> = {
  book: 'bg-secondary',
  brilliant: 'bg-sky-100 dark:bg-sky-950',
  great: 'bg-blue-100 dark:bg-blue-950',
  best: 'bg-green-100 dark:bg-green-950',
  excellent: 'bg-green-100 dark:bg-green-950',
  good: 'bg-secondary',
  inaccuracy: 'bg-amber-100 dark:bg-amber-950',
  mistake: 'bg-orange-100 dark:bg-orange-950',
  blunder: 'bg-red-100 dark:bg-red-950',
};
