import { MiniBoard } from '@/components/board/mini';
import * as React from 'react';
import { View } from 'react-native';

/** A position to look at, not play: the squares that matter highlighted. */
export function StaticBoard({ fen, squares, size, flipped }: { fen: string; squares?: string[]; size: number; flipped?: boolean }) {
  return (
    <View className="items-center" accessible accessibilityRole="image" accessibilityLabel="Chess board">
      <MiniBoard size={size} fen={fen} flipped={flipped} squares={squares} />
    </View>
  );
}
