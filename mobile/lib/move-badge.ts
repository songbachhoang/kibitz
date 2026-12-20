import type { MoveReview } from '@lib/types';

type Cls = MoveReview['cls'];

/** One colour per move label (same as tailwind's `move-*` colours), for icons, dots and bars. */
export const MOVE_COLOR: Record<Cls, string> = {
  brilliant: '#2dd4bf',
  great: '#5b8cff',
  best: '#3ccf7e',
  excellent: '#3ccf7e',
  good: '#8fb39f',
  book: '#c9a66b',
  inaccuracy: '#f5c542',
  mistake: '#ff8a3d',
  blunder: '#ff4d57',
};

/** The chess-book sign for each label, shown in its coloured circle. */
export const MOVE_GLYPH: Record<Cls, string> = {
  brilliant: '!!',
  great: '!',
  best: '★',
  excellent: '✓',
  good: '✓',
  book: '≡',
  inaccuracy: '?!',
  mistake: '?',
  blunder: '??',
};

/** Badge background per move label, shared by the review screens: the label's colour, tinted. */
export const MOVE_BADGE: Record<Cls, string> = {
  book: 'bg-move-book/20',
  brilliant: 'bg-move-brilliant/20',
  great: 'bg-move-great/20',
  best: 'bg-move-best/20',
  excellent: 'bg-move-excellent/20',
  good: 'bg-move-good/20',
  inaccuracy: 'bg-move-inaccuracy/20',
  mistake: 'bg-move-mistake/20',
  blunder: 'bg-move-blunder/20',
};
