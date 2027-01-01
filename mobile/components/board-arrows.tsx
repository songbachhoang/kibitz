import { col, row } from '@/components/board/geometry';
import { appear, vanish } from '@/lib/motion';
import * as React from 'react';
import Animated from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

export type Arrow = { from: string; to: string; color: string };

const START = 0.34; // leaves the moving piece in sight
const TIP = 0.06; // short of the middle of the square it goes to
const HALF = 0.085; // half the shaft's width
const HEAD = { length: 0.4, half: 0.24 };

type Point = { x: number; y: number };

/** One arrow as a single outline, so where the shaft meets the head doesn't show. A knight's bends like his move. */
export function arrowPath(a: Point, b: Point): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const knight = Math.round(Math.abs(dx * dy)) === 2 && Math.round(Math.abs(dx) + Math.abs(dy)) === 3;
  // The bend: the long way first, then the short one.
  const corner = knight ? (Math.abs(dx) > Math.abs(dy) ? { x: b.x, y: a.y } : { x: a.x, y: b.y }) : undefined;
  const p = (q: Point) => `${q.x.toFixed(3)} ${q.y.toFixed(3)}`;
  const unit = (from: Point, to: Point) => {
    const len = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    return { x: (to.x - from.x) / len, y: (to.y - from.y) / len };
  };
  const side = (q: Point, u: Point, w: number, along = 0) => ({ x: q.x + u.x * along - u.y * w, y: q.y + u.y * along + u.x * w });

  const u = unit(a, corner ?? b); // out of the first square
  const v = unit(corner ?? a, b); // into the last
  const start = { x: a.x + u.x * START, y: a.y + u.y * START };
  const tip = { x: b.x - v.x * TIP, y: b.y - v.y * TIP };
  const neck = { x: tip.x - v.x * HEAD.length, y: tip.y - v.y * HEAD.length };
  const out = [side(start, u, HALF)];
  const back = [side(start, u, -HALF)];
  if (corner) {
    const turn = u.x * v.y - u.y * v.x; // which way it bends
    out.push(side(corner, u, HALF, -HALF * turn));
    back.push(side(corner, u, -HALF, HALF * turn));
  }
  out.push(side(neck, v, HALF), side(neck, v, HEAD.half), tip, side(neck, v, -HEAD.half), side(neck, v, -HALF));
  return `M${[...out, ...back.reverse()].map(p).join('L')}Z`;
}

/** Arrows drawn over a board of the same size, from square to square. Touches go through to the board. */
export function BoardArrows({ size, flipped, arrows }: { size: number; flipped?: boolean; arrows: Arrow[] }) {
  const at = (sq: string) => (flipped ? { x: 7.5 - col(sq), y: 7.5 - row(sq) } : { x: col(sq) + 0.5, y: row(sq) + 0.5 });
  if (!arrows.length) return null;
  return (
    // New arrows fade in; the key makes each set a new one.
    <Animated.View key={arrows.map((a) => a.from + a.to + a.color).join()} entering={appear} exiting={vanish} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
      <Svg width={size} height={size} viewBox="0 0 8 8">
        {arrows.map(({ from, to, color }) => (
          <Path key={from + to + color} d={arrowPath(at(from), at(to))} fill={color} stroke={color} strokeWidth={0.05} strokeLinejoin="round" opacity={0.86} />
        ))}
      </Svg>
    </Animated.View>
  );
}
