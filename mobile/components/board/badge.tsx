import { col, row } from '@/components/board/geometry';
import { MoveIcon } from '@/components/game-ui';
import type { MoveClass } from '@lib/types';
import { Check, X } from 'lucide-react-native';
import * as React from 'react';
import { View } from 'react-native';
import Animated, { ZoomIn, ZoomOut } from 'react-native-reanimated';

export type BoardBadge = { square: string; mark: MoveClass | 'right' | 'wrong' };

/** A round mark on a square's top corner, as a coach would stick it on: ?? on a blunder, a tick on the right move. */
export function Badge({ square, mark, cell, flipped }: BoardBadge & { cell: number; flipped: boolean }) {
  const size = Math.round(cell * 0.5);
  const x = flipped ? 7 - col(square) : col(square);
  const y = flipped ? 7 - row(square) : row(square);
  // Over the corner of its square, kept on the board at the edges.
  const left = Math.min((x + 1) * cell - size * 0.62, cell * 8 - size + 4);
  const top = Math.max(y * cell - size * 0.38, -4);
  return (
    <Animated.View
      key={square + mark}
      entering={ZoomIn.springify().damping(13).stiffness(260).mass(0.7)}
      exiting={ZoomOut.duration(120)}
      pointerEvents="none"
      style={{ position: 'absolute', left, top, width: size, height: size, borderRadius: size / 2, boxShadow: '0 1px 4px rgba(8, 12, 24, 0.45)' }}>
      {mark === 'right' || mark === 'wrong' ? (
        <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: mark === 'right' ? '#2ed17a' : '#ff4d57' }} className="items-center justify-center">
          {mark === 'right' ? <Check size={size * 0.66} strokeWidth={4} color="#06210f" /> : <X size={size * 0.66} strokeWidth={4} color="#fff" />}
        </View>
      ) : (
        <MoveIcon cls={mark} size={size} />
      )}
    </Animated.View>
  );
}
