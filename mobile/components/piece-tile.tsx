import type { PieceCode } from '@/components/board/geometry';
import { PIECE_IMAGE } from '@/components/board/pieces';
import * as React from 'react';
import { Image, View } from 'react-native';

/** A chess piece standing on a coloured tile, where other apps have an icon. */
export function PieceTile({ piece, color, size = 44, dim }: { piece: PieceCode; color: string; size?: number; dim?: boolean }) {
  return (
    <View
      style={{ width: size, height: size, borderRadius: size * 0.27, borderCurve: 'continuous', backgroundColor: color, opacity: dim ? 0.45 : 1 }}
      className="items-center justify-center overflow-hidden">
      <Image source={PIECE_IMAGE[piece]} style={{ width: size * 0.84, height: size * 0.84 }} fadeDuration={0} />
    </View>
  );
}
