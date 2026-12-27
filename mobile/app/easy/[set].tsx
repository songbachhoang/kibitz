import { noteOpened } from '@/lib/activity';
import { ResultBanner, RunBar } from '@/components/game-ui';
import { PlayItOut } from '@/components/play-it-out';
import { PuzzleBoard } from '@/components/puzzle-board';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { getBasics, recordEasy, useBasics } from '@/lib/store';
import { getConcept } from '@lib/concepts';
import { EASY_SETS, easyPuzzles, isEasySet } from '@lib/easy-sets';
import { solution } from '@lib/practice';
import { puzzleNote } from '@lib/puzzle-notes';
import type { Grade } from '@lib/srs';
import type { Side } from '@lib/types';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';

// A beginners' puzzle set (rated 400–900), easiest first, picking up where you left off.
export default function EasySetScreen() {
  const { set } = useLocalSearchParams<{ set: string }>();
  const valid = isEasySet(set) ? set : undefined;
  const { width } = useWindowDimensions();
  const boardSize = Math.floor((width - 32) / 8) * 8;
  const puzzles = React.useMemo(() => (valid ? easyPuzzles(valid) : []), [valid]);
  const stats = useBasics().puzzles[valid ?? 'mate-in-1'];
  const [i, setI] = React.useState(() => {
    const first = puzzles.findIndex((p) => !stats?.solved.includes(p.id));
    return first === -1 ? 0 : first;
  });
  const [outcome, setOutcome] = React.useState<Grade>();
  const scroll = React.useRef<ScrollView>(null);
  React.useEffect(() => {
    if (valid) noteOpened('easy', valid);
  }, [valid]);

  if (!valid || !puzzles.length) {
    return (
      <View className="flex-1 items-center justify-center gap-4 p-6">
        <Stack.Screen options={{ title: 'Puzzles' }} />
        <Text className="text-muted-foreground">No puzzles here.</Text>
      </View>
    );
  }

  const info = EASY_SETS[valid];
  const p = puzzles[i];
  const concept = getConcept(info.concept);
  const solved = stats?.solved.length ?? 0;
  const side = p.fen.split(' ')[1] === 'w' ? 'White' : 'Black';

  function done(o: Grade) {
    setOutcome(o);
    // A shown answer isn't a solve.
    if (o !== 'revealed') recordEasy(valid!, p.id, o === 'first-try');
  }

  function next() {
    setOutcome(undefined);
    const solvedNow = new Set(getBasics().puzzles[valid!]?.solved);
    const order = puzzles.map((_, k) => (i + 1 + k) % puzzles.length);
    setI(order.find((k) => !solvedNow.has(puzzles[k].id)) ?? order[0]);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }

  return (
    <>
      <Stack.Screen options={{ title: info.title }} />
      <ScrollView ref={scroll} contentContainerClassName="gap-4 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-2">
          <RunBar done={solved} total={puzzles.length} />
          <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">
            Puzzle {i + 1} of {puzzles.length} · {solved} solved
          </Text>
          <Text className="text-2xl font-black tracking-tight">You're {side}</Text>
          <Text className="text-sm text-muted-foreground">{info.goal}</Text>
        </View>

        <PuzzleBoard key={p.id} puzzle={p} size={boardSize} outcome={outcome} onDone={done} />

        {outcome && (
          <ResultBanner grade={outcome}>
            <Text className="text-sm leading-5">{puzzleNote(p, true) ?? info.tip}</Text>
          </ResultBanner>
        )}

        {outcome && (
          <PlayItOut
            start={solution(p).at(-1)!.after}
            side={p.fen.split(' ')[1] as Side}
            from={{ title: 'From a puzzle', plan: 'You’re ahead. Trade pieces, keep yours safe, and win it.' }}
          />
        )}

        <View className="flex-row gap-2">
          {concept && (
            <Button variant="outline" className="flex-1" onPress={() => router.push(`/concepts/${concept.id}`)}>
              <Text numberOfLines={1}>Read: {concept.title}</Text>
            </Button>
          )}
          <Button variant={outcome ? 'default' : 'outline'} className="flex-1" onPress={next}>
            <Text>{outcome ? 'Next puzzle' : 'Skip'}</Text>
          </Button>
        </View>
        <Text className="text-center text-xs text-muted-foreground">Puzzle {p.id.replace('lichess:', '')} from the Lichess puzzle database (CC0).</Text>
      </ScrollView>
    </>
  );
}
