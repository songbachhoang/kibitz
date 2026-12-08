import { BOARD_COLORS, OUTCOME, PuzzleBoard } from '@/components/puzzle-board';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { getConcept } from '@lib/concepts';
import { THEMES } from '@lib/lesson';
import { exampleFor } from '@lib/puzzle-bank';
import type { Grade } from '@lib/srs';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { Platform, ScrollView, useWindowDimensions, View } from 'react-native';
import Chessboard, { type ChessboardRef } from 'react-native-chessboard';

// One idea: what it is, how to spot it, an example on the board (a real puzzle to try, for the
// tactics), and the theme's 40 practice puzzles.
const SERIF = { fontFamily: Platform.select({ ios: 'Georgia', default: 'serif' }) };
type Square = Parameters<ChessboardRef['highlight']>[0]['square'];

export default function ConceptScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = getConcept(id);
  const { width } = useWindowDimensions();
  const boardSize = Math.floor((width - 32) / 8) * 8;
  const [outcome, setOutcome] = React.useState<Grade>();
  const ex = c?.example;
  const puzzle = React.useMemo(() => (ex && 'puzzleTag' in ex ? exampleFor(ex.puzzleTag) : undefined), [ex]);

  if (!c) {
    return (
      <View className="flex-1 items-center justify-center p-6">
        <Stack.Screen options={{ title: 'Concept' }} />
        <Text className="text-muted-foreground">This concept isn't in the library.</Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: c.group }} />
      <ScrollView contentContainerClassName="gap-4 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-1">
          <Text className="text-2xl font-semibold tracking-tight">{c.title}</Text>
          <Text className="text-muted-foreground">{c.summary}</Text>
        </View>
        {c.body.map((p, i) => (
          <Text key={i} style={SERIF} className="text-base leading-6">
            {p}
          </Text>
        ))}
        <View className="gap-1.5 rounded-lg bg-secondary p-3">
          <Text className="text-xs font-medium uppercase tracking-wide text-muted-foreground">How to spot it</Text>
          {c.spot.map((s, i) => (
            <Text key={i} className="text-sm">
              • {s}
            </Text>
          ))}
        </View>

        {ex && 'fen' in ex && (
          <View className="gap-2">
            <StaticBoard fen={ex.fen} squares={ex.squares ?? []} size={boardSize} />
            <Text className="text-center text-sm text-muted-foreground">{ex.caption}</Text>
          </View>
        )}
        {ex && 'puzzleTag' in ex && puzzle && (
          <View className="gap-2">
            <Text className="font-medium">
              Try it: {puzzle.fen.split(' ')[1] === 'w' ? 'White' : 'Black'} to play. {ex.caption}
            </Text>
            <PuzzleBoard key={puzzle.id} puzzle={puzzle} size={boardSize} outcome={outcome} onDone={setOutcome} />
            {outcome && <Text className="text-center text-sm text-muted-foreground">{OUTCOME[outcome]}</Text>}
          </View>
        )}

        <Button onPress={() => router.push(`/practice/${c.theme}`)}>
          <Text>Practise: {THEMES[c.theme].topic.toLowerCase()} (40 puzzles)</Text>
        </Button>
      </ScrollView>
    </>
  );
}

function StaticBoard({ fen, squares, size }: { fen: string; squares: string[]; size: number }) {
  const board = React.useRef<ChessboardRef>(null);
  React.useEffect(() => {
    // Highlights go on once the board has laid out its pieces.
    const t = setTimeout(() => squares.forEach((s) => board.current?.highlight({ square: s as Square, color: 'rgba(250, 204, 21, 0.5)' })), 50);
    return () => clearTimeout(t);
  }, [squares]);
  return (
    <View className="items-center">
      <Chessboard ref={board} boardSize={size} fen={fen} gestureEnabled={false} colors={BOARD_COLORS} />
    </View>
  );
}
