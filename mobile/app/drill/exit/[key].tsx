import { GradeBadge } from '@/components/game-ui';
import { OUTCOME, PuzzleBoard } from '@/components/puzzle-board';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { markDone } from '@/lib/activity';
import { recordDrillMiss, type DrillMiss } from '@/lib/drill';
import { useGames } from '@/lib/store';
import { numbered } from '@lib/opening-plans';
import { exitPuzzle, moveLabel, numberedFrom, yourExits } from '@lib/opening-trainer';
import type { Grade } from '@lib/srs';
import { Chess } from 'chess.js';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';

// One place your games left the book: find a book move there, then play on along the main line.
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export default function ExitDrillScreen() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const games = useGames();
  const { width } = useWindowDimensions();
  const boardSize = Math.floor((width - 32) / 8) * 8;
  // Fixed when the screen opens, so a lesson saved meanwhile doesn't reshuffle it.
  const [groups] = React.useState(() => yourExits(games).groups);
  const index = groups.findIndex((g) => g.key === key);
  const group = groups[index];
  const puzzle = React.useMemo(() => (group ? exitPuzzle(group) : undefined), [group]);
  const [outcome, setOutcome] = React.useState<Grade>();
  const [misses, setMisses] = React.useState<DrillMiss[]>([]);

  if (!group || !puzzle) {
    return (
      <View className="flex-1 items-center justify-center gap-4 p-6">
        <Stack.Screen options={{ title: 'Your exits' }} />
        <Text className="text-center text-muted-foreground">This exit isn't in your lesson games any more.</Text>
        <Button onPress={() => router.back()}>
          <Text>Back</Text>
        </Button>
      </View>
    );
  }

  const { exit } = group;
  const next = groups[index + 1];
  const side = exit.fen.split(' ')[1] === 'w' ? 'White' : 'Black';
  const toDeck = misses.filter((m) => !m.book).length;
  const board = new Chess(exit.fen);
  const mainLine = numberedFrom(
    exit.ply,
    puzzle.line.map((u) => board.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san)
  );

  return (
    <>
      <Stack.Screen options={{ title: 'Your exits' }} />
      <ScrollView contentContainerClassName="gap-4 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-1">
          <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">{group.opening ?? 'Your games'}</Text>
          <Text className="text-2xl font-black tracking-tight">Find the book move</Text>
          <Text className="text-sm text-muted-foreground">
            {numbered(exit.moves.join(' '))}. You played {group.played.map((san) => moveLabel(exit.ply, san)).join(' or ')} here in{' '}
            {plural(group.games.length, 'game')}. {side} to move: play a book move, then go on with the main line.
          </Text>
        </View>

        <PuzzleBoard
          key={puzzle.id}
          puzzle={puzzle}
          size={boardSize}
          outcome={outcome}
          onDone={(o) => {
            setOutcome(o);
            markDone(`exit:${group.key}`);
          }}
          drill
          onMiss={(m) => {
            const miss = recordDrillMiss(m, group.opening ?? 'Your games');
            setMisses((all) => [...all, miss]);
            return miss.message;
          }}
        />

        {outcome && (
          <Card className="gap-2 py-4">
            <CardHeader className="px-4">
              <View className="flex-row items-center justify-between">
                <CardTitle>{outcome === 'first-try' ? 'Back in the book' : 'Again tomorrow'}</CardTitle>
                <GradeBadge grade={outcome}>{OUTCOME[outcome]}</GradeBadge>
              </View>
            </CardHeader>
            <CardContent className="gap-2 px-4">
              <Text className="text-sm">
                Book moves here: {exit.book.map((b) => moveLabel(exit.ply, b.san)).join(', ')}.
              </Text>
              <Text className="text-sm text-muted-foreground">Main line: {mainLine}</Text>
              {misses.map((m, k) => (
                <Text key={k} className="text-sm">
                  You played {m.played}; the main line goes {m.right}.
                </Text>
              ))}
              {toDeck > 0 && (
                <Text className="text-sm text-muted-foreground">
                  {toDeck === 1 ? 'That position is' : 'Those positions are'} in your review deck for tomorrow.
                </Text>
              )}
            </CardContent>
          </Card>
        )}

        <View className="gap-1">
          <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">From your games</Text>
          {group.games.map((g) => (
            <Text key={g.gameId} className="text-sm text-muted-foreground">
              {g.title}
            </Text>
          ))}
        </View>

        {next ? (
          <Button variant={outcome ? 'default' : 'outline'} onPress={() => router.replace(`/drill/exit/${next.key}`)}>
            <Text>{outcome ? 'Next exit' : 'Skip'}</Text>
          </Button>
        ) : (
          <Button variant={outcome ? 'default' : 'outline'} onPress={() => router.back()}>
            <Text>Done</Text>
          </Button>
        )}
      </ScrollView>
    </>
  );
}
