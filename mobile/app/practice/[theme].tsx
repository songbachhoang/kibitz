import { noteOpened } from '@/lib/activity';
import { ResultBanner, RunBar } from '@/components/game-ui';
import { PlayItOut } from '@/components/play-it-out';
import { PuzzleBoard } from '@/components/puzzle-board';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useLevel } from '@/lib/level';
import { getPractice, recordPractice, usePractice } from '@/lib/store';
import { conceptFor } from '@lib/concepts';
import { THEMES } from '@lib/lesson';
import { SPOT, LICHESS_THEMES, solution } from '@lib/practice';
import type { Theme } from '@lib/positional';
import { puzzlesFor } from '@lib/puzzle-bank';
import { puzzleNote } from '@lib/puzzle-notes';
import type { Grade } from '@lib/srs';
import type { Side } from '@lib/types';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';

// Practice puzzles on one theme, easiest first, picking up where you left off.
export default function PracticeScreen() {
  const { theme } = useLocalSearchParams<{ theme: string }>();
  const valid = Object.hasOwn(LICHESS_THEMES, theme) ? (theme as Theme) : undefined;
  const { width } = useWindowDimensions();
  const boardSize = Math.floor((width - 32) / 8) * 8;
  const puzzles = React.useMemo(() => (valid ? puzzlesFor(valid) : []), [valid]);
  const beginner = useLevel() === 'beginner';
  const stats = usePractice()[valid ?? 'fork'];
  const [i, setI] = React.useState(() => {
    const first = puzzles.findIndex((p) => !stats?.solved.includes(p.id));
    return first === -1 ? 0 : first;
  });
  const [outcome, setOutcome] = React.useState<Grade>();
  const scroll = React.useRef<ScrollView>(null);
  React.useEffect(() => {
    if (valid) noteOpened('theme', valid);
  }, [valid]);

  if (!valid) {
    return (
      <View className="flex-1 items-center justify-center gap-4 p-6">
        <Stack.Screen options={{ title: 'Practice' }} />
        <Text className="text-muted-foreground">No puzzles for this theme.</Text>
      </View>
    );
  }

  const p = puzzles[i];
  const concept = conceptFor(valid);
  const solved = stats?.solved.length ?? 0;

  function done(o: Grade) {
    setOutcome(o);
    // A shown answer isn't a solve.
    if (o !== 'revealed') recordPractice(valid!, p.id, o === 'first-try');
  }

  function next() {
    setOutcome(undefined);
    // The next one you haven't solved yet; once all are done, simply the next one.
    const done = new Set(getPractice()[valid!]?.solved);
    const order = puzzles.map((_, k) => (i + 1 + k) % puzzles.length);
    setI(order.find((k) => !done.has(puzzles[k].id)) ?? order[0]);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }

  return (
    <>
      <Stack.Screen options={{ title: THEMES[valid].topic }} />
      <ScrollView ref={scroll} contentContainerClassName="gap-4 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-2">
          <RunBar done={solved} total={puzzles.length} />
          <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">
            Puzzle {i + 1} of {puzzles.length} · rated {p.rating}
          </Text>
          <Text className="text-2xl font-black tracking-tight">{p.fen.split(' ')[1] === 'w' ? 'White' : 'Black'} to play and win</Text>
          <Text className="text-sm text-muted-foreground">
            {solved} of {puzzles.length} done · {stats?.firstTry ?? 0} first try
          </Text>
        </View>

        <PuzzleBoard key={p.id} puzzle={p} size={boardSize} outcome={outcome} onDone={done} />

        {outcome && (
          <>
            <ResultBanner grade={outcome}>
              <Text className="text-sm leading-5">{puzzleNote(p, beginner) ?? SPOT[valid]}</Text>
            </ResultBanner>
            <PlayItOut
              start={solution(p).at(-1)!.after}
              side={p.fen.split(' ')[1] as Side}
              from={{ title: 'From a puzzle', plan: 'You found the tactic. Now win the game with it.' }}
            />
          </>
        )}

        <View className="flex-row gap-2">
          <Button variant="outline" className="flex-1" onPress={() => router.push(`/concepts/${concept.id}`)}>
            <Text>Read: {concept.title}</Text>
          </Button>
          <Button variant={outcome ? 'default' : 'outline'} className="flex-1" onPress={next}>
            <Text>{outcome ? 'Next puzzle' : 'Skip'}</Text>
          </Button>
        </View>
        <Text className="text-center text-xs text-muted-foreground">Puzzle {p.id.replace('lichess:', '')} from the Lichess puzzle database (CC0).</Text>
      </ScrollView>
    </>
  );
}
