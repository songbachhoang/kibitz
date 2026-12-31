import { winPct } from '@lib/analysis';
import type { PositionEval, Side } from '@lib/types';
import * as React from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

/** Win share of the side at the bottom of the board, 0–100. */
export const forBottom = (e: Pick<PositionEval, 'cp' | 'mate'> | undefined, bottom: Side) => (e ? (bottom === 'w' ? winPct(e) : 100 - winPct(e)) : 50);

const FILL = { w: '#eef2fa', b: '#40507a' };

/** Who's better, as a bar beside the board: each side's colour on its own end, as long as its chances. */
export function EvalBar({ height, share, bottom }: { height: number; share: number; bottom: Side }) {
  // Neither side's end goes quite away.
  const part = Math.max(3, Math.min(97, share));
  const fill = useSharedValue(part);
  React.useEffect(() => {
    fill.value = withTiming(part, { duration: 260 });
  }, [part, fill]);
  const style = useAnimatedStyle(() => ({ height: `${fill.value}%` }));
  return (
    <View
      style={{ height, backgroundColor: FILL[bottom === 'w' ? 'b' : 'w'] }}
      className="w-3 justify-end overflow-hidden rounded-[5px]"
      accessible
      accessibilityLabel={`${bottom === 'w' ? 'White' : 'Black'}’s chances: ${Math.round(share)}%`}>
      <Animated.View style={[style, { backgroundColor: FILL[bottom] }]} className="w-full" />
      {/* The middle: even. */}
      <View style={{ top: height / 2 - 1 }} className="absolute inset-x-0 h-0.5 bg-primary" />
    </View>
  );
}
