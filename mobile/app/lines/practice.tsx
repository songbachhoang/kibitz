import { Footer, ResultBanner, RunBar } from '@/components/game-ui';
import { COLOR } from '@/components/line-ui';
import { PuzzleBoard } from '@/components/puzzle-board';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { markDone } from '@/lib/activity';
import { useLevel } from '@/lib/level';
import { keepLineMiss, practiceNow } from '@/lib/lines';
import { recordLineRun } from '@/lib/store';
import { sanWords } from '@lib/levels';
import { whyThis } from '@lib/line-notes';
import { pathText, practicePuzzle } from '@lib/lines';
import { moveLabel } from '@lib/opening-trainer';
import type { Grade } from '@lib/srs';
import { Chess } from 'chess.js';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';

// Up to eight positions from your own openings, one move each: the ones you've just changed first, then
// where you waver. `path` and `side` keep it to one line, `chosen` to what comes from one new move.

export default function LinePracticeScreen() {
  const { path, side, chosen } = useLocalSearchParams<{ path?: string; side?: string; chosen?: string }>();
  const beginner = useLevel() === 'beginner';
  const { width, height } = useWindowDimensions();
  const boardSize = Math.floor(Math.min(width - 32, height * 0.5) / 8) * 8;
  // Fixed when it opens, so an answer doesn't reshuffle the rest.
  const [items] = React.useState(() => {
    if (!path) return practiceNow();
    const line = path.split('_');
    const all = practiceNow({ path: line, side: side === 'b' ? 'b' : 'w' });
    return chosen ? all.filter((i) => i.path.length === line.length || i.path[line.length] === chosen).filter((i) => i.fresh) : all;
  });
  const [at, setAt] = React.useState(0);
  const [outcome, setOutcome] = React.useState<Grade>();
  const [right, setRight] = React.useState(0);
  const item = items[at];
  const puzzle = React.useMemo(() => item && practicePuzzle(item), [item]);

  if (!item || !puzzle) {
    const done = items.length > 0;
    return (
      <View className="flex-1 justify-center gap-4 p-6">
        <Stack.Screen options={{ title: 'Practice' }} />
        <Text className="text-3xl font-black tracking-tight">{done ? `${right} of ${items.length} right` : 'Nothing to practise now'}</Text>
        <Text className="leading-6 text-muted-foreground">
          {!done
            ? 'Every position is learned for now. They come back when it’s time.'
            : right === items.length
              ? 'You know these. They’ll come back later, to make sure they stick.'
              : 'The ones you missed come back tomorrow, with your other mistakes.'}
        </Text>
        <Button onPress={() => router.back()}>
          <Text>Done</Text>
        </Button>
      </View>
    );
  }

  const mine: 'w' | 'b' = item.path.length % 2 ? 'b' : 'w';
  const them = COLOR[mine === 'w' ? 'b' : 'w'];
  const last = item.path.at(-1);
  const move = last && (beginner ? sanWords(last) : moveLabel(item.path.length - 1, last));

  function done(o: Grade) {
    setOutcome(o);
    recordLineRun(item.key, o === 'first-try');
    if (o === 'first-try') setRight((n) => n + 1);
    // Shown without a try: it belongs in the deck as much as a wrong move does.
    if (o === 'revealed') keepLineMiss(item, item.answer);
    if (at === items.length - 1) markDone('lines');
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Practice' }} />
      <ScrollView contentContainerClassName="gap-4 px-4 pb-8 pt-2" contentInsetAdjustmentBehavior="automatic">
        <RunBar done={at + (outcome ? 1 : 0)} total={items.length} />
        <View className="gap-1">
          <Text className="text-3xl font-black tracking-tight" accessibilityRole="header">
            Your move
          </Text>
          <Text className="leading-6 text-muted-foreground">
            {move ? `${them} plays ${move}${item.met ? `, as in ${item.met.games} of your ${item.met.of} games here` : ''}.` : 'The first move is yours.'}
          </Text>
          {!beginner && item.path.length > 1 && <Text className="text-sm font-bold text-muted-foreground">{pathText(item.path)}</Text>}
        </View>
        <PuzzleBoard
          key={`${item.key}:${at}`}
          puzzle={puzzle}
          size={boardSize}
          outcome={outcome}
          onDone={done}
          drill
          onMiss={({ uci }) => {
            const played = new Chess(puzzle.fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san;
            keepLineMiss(item, played);
            return beginner ? 'Not this one.' : `${played} isn’t your move here.`;
          }}
        />
        {outcome && (
          <ResultBanner grade={outcome}>
            <Text className="text-sm leading-5">
              {beginner ? sanWords(item.answer).replace(/^./, (c) => c.toUpperCase()) : moveLabel(item.path.length, item.answer)}: {whyThis(item.path, item.answer).replace(/^It/, 'it')}
            </Text>
          </ResultBanner>
        )}
      </ScrollView>
      {outcome && (
        <Footer>
          <Button
            className="flex-1"
            onPress={() => {
              setAt((n) => n + 1);
              setOutcome(undefined);
            }}>
            <Text>{at === items.length - 1 ? 'Finish' : 'Next'}</Text>
          </Button>
        </Footer>
      )}
    </>
  );
}
