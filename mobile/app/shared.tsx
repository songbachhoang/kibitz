import Chessboard, { type ChessboardRef } from '@/components/chess-board';
import { Footer } from '@/components/game-ui';
import { PuzzleBoard } from '@/components/puzzle-board';
import { SaveGuest } from '@/components/save-guest';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { createNativeEngine } from '@/engine/native-engine';
import { openGuest, type MyGame, useGame } from '@/lib/my-games';
import { tellFrom } from '@/lib/replay';
import { BOARD_COLORS } from '@/lib/theme';
import { variantName } from '@lib/chess960';
import { parseGame, pliesBefore } from '@lib/pgn';
import type { Puzzle } from '@lib/practice';
import { findPuzzle, goodMoves, whoWon } from '@lib/share';
import { unpackGame, type Shared } from '@lib/share-link';
import type { Grade } from '@lib/srs';
import { plyLabel } from '@lib/traps';
import { Chess, type Square } from 'chess.js';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import * as React from 'react';
import { ActivityIndicator, ScrollView, useWindowDimensions, View } from 'react-native';

// A game someone sent as a link. It opens on the board, or on the move they ask you to find; from there
// the phone reviews it like any other game. It joins your games only when you save it.

type Opened = { shared: Shared; game: MyGame } | { error: string };

function read(link: string | undefined): Opened {
  try {
    const shared = unpackGame(link ?? '');
    const game = openGuest(shared.game);
    if (shared.side) tellFrom(game.id, shared.side);
    return { shared, game };
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'That link couldn’t be opened.' };
  }
}

export default function SharedScreen() {
  const { g } = useLocalSearchParams<{ g?: string }>();
  return <Opening key={g} link={g} />;
}

function Opening({ link }: { link?: string }) {
  const [opened] = React.useState(() => read(link));
  if ('error' in opened) {
    return (
      <View className="flex-1 items-center justify-center gap-4 p-6">
        <Stack.Screen options={{ title: 'Shared game' }} />
        <Text className="text-center text-muted-foreground">{opened.error}</Text>
        <Button onPress={() => router.dismissTo('/')}>
          <Text>Go to Home</Text>
        </Button>
      </View>
    );
  }
  return opened.shared.find ? <FindIt {...opened} /> : <LookAtIt {...opened} />;
}

const useBoardSize = () => Math.floor((useWindowDimensions().width - 32) / 8) * 8;
const sq = (uci: string) => ({ from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square });

/** What's left to do with the game, on every screen here. */
function Next({ game }: { game: MyGame }) {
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

function LookAtIt({ shared, game }: { shared: Shared; game: MyGame }) {
  const size = useBoardSize();
  const board = React.useRef<ChessboardRef>(null);
  const { moves, fens } = React.useMemo(() => parseGame(shared.game.pgn), [shared]);
  const [ply, setPly] = React.useState(shared.ply || moves.length);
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
            {whoWon(shared.game)}
          </Text>
          <Text className="text-sm font-semibold text-muted-foreground">
            {[shared.game.opening ?? variantName(shared.game), count === 1 ? '1 move' : `${count} moves`].filter(Boolean).join(' · ')}
          </Text>
        </View>
        <View className="items-center overflow-hidden rounded-xl">
          <Chessboard
            ref={board}
            boardSize={size}
            fen={fens[ply]}
            flipped={(game.side ?? shared.side) === 'b'}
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

/** How long the phone looks at the position before you can try, and then at every other move in it. */
const LOOK = { depth: 20, ms: 1200, lines: 3 };
const REST = { depth: 14, ms: 2500, lines: 40 };

/** The position as a puzzle, judged by this phone's Stockfish. Null when it can't: then there's nothing to check a try with. */
function useFind(id: string, fen: string, lastMove?: string) {
  const [puzzle, setPuzzle] = React.useState<Puzzle | null>();
  const have = React.useRef(false);
  useFocusEffect(
    React.useCallback(() => {
      if (have.current) return;
      const engine = createNativeEngine(LOOK.lines);
      let live = true;
      (async () => {
        const first = await engine.analyse(fen, LOOK.depth, LOOK.ms);
        const found = findPuzzle(id, fen, lastMove, first.lines);
        if (!live) return;
        setPuzzle(found ?? null);
        if (!found) return;
        // Then the moves it hadn't got to: one as good as the best is never called wrong.
        const rest = await engine.analyse(fen, REST.depth, REST.ms, { multiPv: REST.lines });
        if (!live) return;
        have.current = true;
        setPuzzle({ ...found, alsoFirst: [...new Set([...(found.alsoFirst ?? []), ...goodMoves(rest.lines)])].filter((m) => m !== found.line[0]) });
      })().catch(() => live && setPuzzle((p) => p ?? null));
      return () => {
        live = false;
        engine.terminate();
      };
    }, [id, fen, lastMove])
  );
  return puzzle;
}

function FindIt({ shared, game }: { shared: Shared; game: MyGame }) {
  const size = useBoardSize();
  const { moves, fens } = React.useMemo(() => parseGame(shared.game.pgn), [shared]);
  const played = moves[shared.ply - 1];
  const fen = fens[shared.ply - 1];
  const puzzle = useFind(`shared:${game.id}:${shared.ply}`, fen, moves[shared.ply - 2]?.lan);
  const [grade, setGrade] = React.useState<Grade>();
  const mover = played.color === 'w' ? 'White' : 'Black';
  const label = plyLabel(pliesBefore(fens[0]) + shared.ply, played.san);
  const best = React.useMemo(() => (puzzle ? new Chess(fen).move({ ...sq(puzzle.line[0]), promotion: puzzle.line[0][4] }).san : undefined), [puzzle, fen]);
  return (
    <>
      <Stack.Screen options={{ title: 'Find the move' }} />
      <ScrollView contentContainerClassName="gap-4 px-4 pb-6 pt-1" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-1">
          <Text className="text-2xl font-black tracking-tight" accessibilityRole="header">
            {mover} to move
          </Text>
          <Text className="text-sm font-semibold text-muted-foreground">
            {shared.game.white} vs {shared.game.black}
          </Text>
        </View>
        {puzzle ? (
          <PuzzleBoard key={puzzle.id} puzzle={puzzle} size={size} outcome={grade} onDone={setGrade} />
        ) : (
          <View className="gap-3">
            <Chessboard boardSize={size} fen={fen} flipped={played.color === 'b'} colors={BOARD_COLORS} gestureEnabled={false} />
            {puzzle === undefined ? (
              <View className="flex-row items-center justify-center gap-2">
                <ActivityIndicator size="small" />
                <Text className="text-sm text-muted-foreground">Getting the position ready…</Text>
              </View>
            ) : (
              <Text className="text-center text-sm text-muted-foreground">
                Moves can’t be checked on this phone right now. Review the game to see the best one.
              </Text>
            )}
          </View>
        )}
        {grade && (
          <Card className="gap-1 px-4 py-4">
            <Text className="text-lg font-black">
              {grade === 'revealed' ? `The move is ${best}` : grade === 'first-try' ? 'Found first try' : 'You found it'}
            </Text>
            <Text className="leading-6 text-muted-foreground">
              {played.san === best ? `That’s what was played in the game, too.` : `In the game, ${mover} played ${label}.`}
            </Text>
          </Card>
        )}
      </ScrollView>
      {grade || puzzle === null ? <Next game={game} /> : null}
    </>
  );
}
