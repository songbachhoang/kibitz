import type { ReviewOptions } from '@lib/analysis';

// How hard the phone looks at a game. Each search stops at depth 14 or after 70 ms, whichever comes
// first; then up to 12 positions around the critical moves are searched again, to depth 18 or for
// 250 ms. So an 85-ply game takes about 10 s on any phone (86 × 70 ms + 12 × 250 ms at most, plus
// a little per search) instead of growing with the phone's speed: to full depth it took a minute on
// an iPhone 16 Pro Max. Checked on a Mac at the same strength for its speed (17 ms / 62 ms): every
// blunder in the four sample games is still flagged; accuracy moves by a point at most.
export const REVIEW_DEPTH = 14;
export const REVIEW: ReviewOptions = {
  moveTimeMs: 70,
  recheckDepth: 18,
  recheckTimeMs: 250,
  recheckLimit: 12,
};
