import { winPct } from '@lib/analysis';
import type { PositionEval, Side } from '@lib/types';
import * as React from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

/** Win share of the side at the bottom of the board, 0–100. */
export const forBottom = (e: Pick<PositionEval, 'cp' | 'mate'> | undefined, bottom: Side) => (e ? (bottom === 'w' ? winPct(e) : 100 - winPct(e)) : 50);

/** Who's better, as a bar beside the board: the bottom side's share fills from below. */
export function EvalBar({ height, share }: { height: number; share: number }) {
  const fill = useSharedValue(share);
  React.useEffect(() => {
    fill.value = withTiming(share, { duration: 260 });
  }, [share, fill]);
  const style = useAnimatedStyle(() => ({ height: `${fill.value}%` }));
  return (
    <View
      style={{ height }}
      className="w-3 justify-end overflow-hidden rounded-full bg-[#0b1020]"
      accessibilityLabel={`Your side's chances ${Math.round(share)}%`}>
      <Animated.View style={style} className="w-full rounded-full bg-[#e8edf7]" />
    </View>
  );
}
