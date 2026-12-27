import Chessboard, { type ChessboardRef } from '@/components/chess-board';
import { Footer } from '@/components/game-ui';
import { SaveGuest } from '@/components/save-guest';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { type MyGame, useGame } from '@/lib/my-games';
import { BOARD_COLORS } from '@/lib/theme';
import { variantName } from '@lib/chess960';
import { parseGame, pliesBefore } from '@lib/pgn';
import { whoWon } from '@lib/share';
import { plyLabel } from '@lib/traps';
import type { Side } from '@lib/types';
import { router, Stack } from 'expo-router';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import * as React from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';

// A game that isn't one of yours, to look through before you review or save it: from a friend's link
// (shared.tsx) or from another app (incoming.tsx).

export const useBoardSize = () => Math.floor((useWindowDimensions().width - 32) / 8) * 8;

/** What's left to do with the game, on every screen here. */
export function Next({ game }: { game: MyGame }) {
  const now = useGame(game.id); // it may have been reviewed since
  return (
    <Footer>
      <SaveGuest id={game.id} className="px-4" />
      <Button className="flex-1" onPress={() => router.push({ pathname: '/game/[id]', params: { id: game.id } })}>
        <Text>{now?.reviewed ? 'Open the review' : 'Review this game'}</Text>
      </Button>
    </Footer>
  );
}

/** `ply`: where it opens; 0 for the end. `from`: whose side the board is seen from when it isn't yours. */
export function LookAtIt({ game, ply: at = 0, from }: { game: MyGame; ply?: number; from?: Side }) {
  const size = useBoardSize();
  const board = React.useRef<ChessboardRef>(null);
  const { moves, fens } = React.useMemo(() => parseGame(game.pgn), [game.pgn]);
  const [ply, setPly] = React.useState(at || moves.length);
  const last = moves[ply - 1];
  React.useEffect(() => {
    board.current?.resetBoard(fens[ply], { lastMove: last ? { from: last.from, to: last.to } : null });
  }, [fens, ply, last]);
  const before = pliesBefore(fens[0]);
  const count = Math.ceil(moves.length / 2);
  return (
    <>
      <Stack.Screen options={{ title: 'Shared game' }} />
      <ScrollView contentContainerClassName="gap-4 px-4 pb-6 pt-1" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-1">
          <Text className="text-2xl font-black tracking-tight" accessibilityRole="header">
            {whoWon(game)}
          </Text>
          <Text className="text-sm font-semibold text-muted-foreground">
            {[game.opening ?? variantName(game), count === 1 ? '1 move' : `${count} moves`].filter(Boolean).join(' · ')}
          </Text>
        </View>
        <View className="items-center overflow-hidden rounded-[6px]">
          <Chessboard
            ref={board}
            boardSize={size}
            fen={fens[ply]}
            flipped={(game.side ?? from) === 'b'}
            colors={BOARD_COLORS}
            durations={{ move: 140 }}
            gestureEnabled={false}
          />
        </View>
        <View className="flex-row items-center gap-3">
          <Button variant="secondary" className="flex-1" disabled={ply === 0} onPress={() => setPly(ply - 1)} accessibilityLabel="Previous move">
            <Icon as={ChevronLeft} size={26} className="text-foreground" />
          </Button>
          <Text className="min-w-20 text-center font-extrabold">{last ? plyLabel(before + ply, last.san) : 'Start'}</Text>
          <Button variant="secondary" className="flex-1" disabled={ply === moves.length} onPress={() => setPly(ply + 1)} accessibilityLabel="Next move">
            <Icon as={ChevronRight} size={26} className="text-foreground" />
          </Button>
        </View>
      </ScrollView>
      <Next game={game} />
    </>
  );
}
