import { col, row, type PieceCode } from '@/components/board/geometry';
import { PIECE_IMAGE } from '@/components/board/pieces';
import { NAME } from '@lib/tactics';
import type { PieceSymbol } from 'chess.js';
import * as Haptics from 'expo-haptics';
import * as React from 'react';
import { Image, Pressable, StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';

const CHOICES: PieceSymbol[] = ['q', 'n', 'r', 'b'];

/** Which piece the pawn becomes, picked on its own file. A tap anywhere else calls the move off. */
export function PromotionPicker({
  to,
  color,
  cell,
  flipped,
  onPick,
}: {
  to: string;
  color: 'w' | 'b';
  cell: number;
  flipped: boolean;
  onPick: (p?: PieceSymbol) => void;
}) {
  const x = flipped ? 7 - col(to) : col(to);
  const top = (flipped ? 7 - row(to) : row(to)) === 0;
  return (
    <Animated.View entering={FadeIn.duration(120)} exiting={FadeOut.duration(100)} style={StyleSheet.absoluteFill}>
      <Pressable
        onPress={() => onPick()}
        accessibilityRole="button"
        accessibilityLabel="Take the move back"
        style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(10, 14, 26, 0.55)', borderRadius: 8 }]}
      />
      <Animated.View
        entering={ZoomIn.duration(160)}
        style={{
          position: 'absolute',
          left: x * cell - 3,
          [top ? 'top' : 'bottom']: -3,
          width: cell + 6,
          padding: 3,
          borderRadius: 14,
          borderCurve: 'continuous',
          backgroundColor: '#f4f6fa',
          flexDirection: top ? 'column' : 'column-reverse',
          boxShadow: '0 8px 24px rgba(5, 8, 18, 0.55)',
        }}>
        {CHOICES.map((p) => (
          <Pressable
            key={p}
            onPress={() => {
              Haptics.selectionAsync().catch(() => undefined);
              onPick(p);
            }}
            accessibilityRole="button"
            accessibilityLabel={NAME[p]}
            style={({ pressed }) => ({ width: cell, height: cell, borderRadius: 11, backgroundColor: pressed ? '#c9d6ee' : 'transparent' })}>
            <Image source={PIECE_IMAGE[(color + p) as PieceCode]} style={{ width: cell, height: cell }} />
          </Pressable>
        ))}
      </Animated.View>
    </Animated.View>
  );
}
