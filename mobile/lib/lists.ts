import { EASY_SETS, type EasySet } from '@lib/easy-sets';
import { LICHESS_THEMES } from '@lib/practice';
import type { Theme } from '@lib/positional';
import { puzzlesFor } from '@lib/puzzle-bank';

// The orders Train and Today both go through.

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[xs.length >> 1] ?? 0;
/** Practice themes easiest first, by the median rating of their bundled puzzles. */
export const THEME_LIST = (Object.keys(LICHESS_THEMES) as Theme[])
  .map((t) => ({ t, r: median(puzzlesFor(t).map((p) => p.rating ?? 0)) }))
  .sort((a, b) => a.r - b.r)
  .map((x) => x.t);
export const EASY_LIST = Object.keys(EASY_SETS) as EasySet[];
/** The checkmates every beginner learns first, easiest first. */
export const BASIC_MATES = ['two-rooks', 'queen-mate', 'rook-mate'];
/** Puzzles per practice theme. */
export const THEME_SIZE = 40;
