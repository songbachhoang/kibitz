import { cn } from '@/lib/utils';
import * as React from 'react';
import { Image, View } from 'react-native';

export const COACH = require('@/assets/pieces/bots/800.png');

/** The coach's portrait: the knight, on a tile. */
export function CoachTile({ size = 44, color = '#2dd4bf' }: { size?: number; color?: string }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, borderCurve: 'continuous', backgroundColor: color }} className="items-center justify-end overflow-hidden">
      <Image source={COACH} style={{ width: size * 0.9, height: size * 0.9 }} fadeDuration={0} />
    </View>
  );
}

/** What the coach says, in a speech bubble. */
export function CoachSays({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <View className="flex-row items-start gap-3.5">
      <CoachTile />
      <View style={{ borderCurve: 'continuous' }} className={cn('flex-1 gap-3 rounded-[20px] bg-card px-4 py-3.5', className)}>
        {/* The tail, from the bubble's edge to the coach. */}
        <View className="absolute -left-[6px] top-[14px] size-4 rotate-45 rounded-[3px] bg-card" />
        {children}
      </View>
    </View>
  );
}
