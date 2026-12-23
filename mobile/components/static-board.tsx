import { BOARD_COLORS } from '@/components/puzzle-board';
import * as React from 'react';
import { View } from 'react-native';
import Chessboard, { type ChessboardRef } from '@/components/chess-board';

type Square = Parameters<ChessboardRef['highlight']>[0]['square'];
const NONE: string[] = [];

/** A position to look at, not play: the squares that matter highlighted. */
export function StaticBoard({ fen, squares = NONE, size, flipped }: { fen: string; squares?: string[]; size: number; flipped?: boolean }) {
  const board = React.useRef<ChessboardRef>(null);
  React.useEffect(() => {
    // Highlights go on once the board has laid out its pieces.
    const t = setTimeout(() => squares.forEach((s) => board.current?.highlight({ square: s as Square, color: 'rgba(255, 200, 61, 0.5)' })), 50);
    return () => clearTimeout(t);
  }, [squares]);
  return (
    <View className="items-center">
      <Chessboard ref={board} boardSize={size} fen={fen} flipped={flipped} gestureEnabled={false} colors={BOARD_COLORS} />
    </View>
  );
}
