import * as React from 'react';
import Svg, { G, Line, Polygon } from 'react-native-svg';

export type Arrow = { from: string; to: string; color: string };

/** Arrows drawn over a board of the same size, from square to square. Touches go through to the board. */
export function BoardArrows({ size, flipped, arrows }: { size: number; flipped?: boolean; arrows: Arrow[] }) {
  const at = (sq: string) => {
    const x = 'abcdefgh'.indexOf(sq[0]);
    const y = 8 - Number(sq[1]);
    return flipped ? { x: 7.5 - x, y: 7.5 - y } : { x: x + 0.5, y: y + 0.5 };
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 8 8" style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
      {arrows.map(({ from, to, color }) => {
        const a = at(from);
        const b = at(to);
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const ux = (b.x - a.x) / len;
        const uy = (b.y - a.y) / len;
        // The shaft stops where the head begins; the head's tip lands just past the square's centre.
        const tip = { x: b.x + ux * 0.1, y: b.y + uy * 0.1 };
        const neck = { x: tip.x - ux * 0.45, y: tip.y - uy * 0.45 };
        return (
          <G key={from + to + color} opacity={0.88}>
            <Line x1={a.x} y1={a.y} x2={neck.x} y2={neck.y} stroke={color} strokeWidth={0.19} strokeLinecap="round" />
            <Polygon points={`${tip.x},${tip.y} ${neck.x - uy * 0.27},${neck.y + ux * 0.27} ${neck.x + uy * 0.27},${neck.y - ux * 0.27}`} fill={color} />
          </G>
        );
      })}
    </Svg>
  );
}
