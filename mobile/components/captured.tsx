import { PIECE_IMAGE } from '@/components/board/pieces';
import { Text } from '@/components/ui/text';
import type { Side } from '@lib/types';
import type { Chess, PieceSymbol } from 'chess.js';
import * as React from 'react';
import { Image, View } from 'react-native';

const ORDER = ['q', 'r', 'b', 'n', 'p'] as const;
const WORTH: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const NAMES = { q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' } as const;

/** What `by` has taken so far, and how far ahead it puts them on the board. */
export function takenBy(chess: Chess, by: Side) {
  const pieces = chess
    .history({ verbose: true })
    .filter((m) => m.captured && m.color === by)
    .map((m) => m.captured!);
  let ahead = 0;
  for (const row of chess.board()) for (const p of row) if (p) ahead += p.color === by ? WORTH[p.type] : -WORTH[p.type];
  return { pieces, ahead };
}

/** The pieces someone has taken, small and side by side, with "+3" for whoever is ahead. */
export function Captured({ taken, by }: { taken: ReturnType<typeof takenBy>; by: Side }) {
  const { pieces, ahead } = taken;
  const theirs = by === 'w' ? 'b' : 'w';
  const said = ORDER.map((t) => [pieces.filter((p) => p === t).length, NAMES[t]] as const)
    .filter(([n]) => n)
    .map(([n, name]) => `${n} ${name}${n === 1 ? '' : 's'}`)
    .join(', ');
  if (!pieces.length && ahead <= 0) return null;
  return (
    <View
      accessible
      accessibilityLabel={[said && `Taken: ${said}`, ahead > 0 && `${ahead} points ahead`].filter(Boolean).join('. ')}
      className="flex-row items-center gap-1.5">
      {pieces.length > 0 && (
        <View style={{ backgroundColor: theirs === 'b' ? '#8fa5cb' : '#3b4a6b' }} className="h-[22px] flex-row items-center rounded-full px-1.5">
          {ORDER.map((t) =>
            pieces
              .filter((p) => p === t)
              .map((_, i) => (
                <Image key={t + i} source={PIECE_IMAGE[`${theirs}${t}`]} style={{ width: 18, height: 18, marginLeft: i ? -10 : 0 }} fadeDuration={0} />
              ))
          )}
        </View>
      )}
      {ahead > 0 && <Text className="text-[13px] font-extrabold tabular-nums text-muted-foreground">+{ahead}</Text>}
    </View>
  );
}
