import { PlayItOut } from '@/components/play-it-out';
import { OUTCOME, PuzzleBoard } from '@/components/puzzle-board';
import { StaticBoard } from '@/components/static-board';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { conceptKey } from '@/lib/basics-progress';
import { recordLesson } from '@/lib/store';
import { getConcept } from '@lib/concepts';
import { THEMES } from '@lib/lesson';
import { exampleFor } from '@lib/puzzle-bank';
import { solution } from '@lib/practice';
import type { Grade } from '@lib/srs';
import type { Side } from '@lib/types';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { Platform, ScrollView, useWindowDimensions, View } from 'react-native';

// One idea: what it is, how to spot it, an example on the board (a real puzzle to try, for the
// tactics), and the theme's 40 practice puzzles.
const SERIF = { fontFamily: Platform.select({ ios: 'Georgia', default: 'serif' }) };

export default function ConceptScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = getConcept(id);
  const { width } = useWindowDimensions();
  const boardSize = Math.floor((width - 32) / 8) * 8;
  const [outcome, setOutcome] = React.useState<Grade>();
  const ex = c?.example;
  const puzzle = React.useMemo(() => (ex && 'puzzleTag' in ex ? exampleFor(ex.puzzleTag) : undefined), [ex]);
  // Reading a page counts on the Start here path (Basics units link to concept pages).
  React.useEffect(() => {
    if (c) recordLesson(conceptKey(c.id));
  }, [c]);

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
          <Text className="text-2xl font-black tracking-tight">{c.title}</Text>
          <Text className="text-muted-foreground">{c.summary}</Text>
        </View>
        {c.body.map((p, i) => (
          <Text key={i} style={SERIF} className="text-base leading-6">
            {p}
          </Text>
        ))}
        <View className="gap-1.5 rounded-lg bg-secondary p-3">
          <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">How to spot it</Text>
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
            <Text className="font-bold">
              Try it: {puzzle.fen.split(' ')[1] === 'w' ? 'White' : 'Black'} to play. {ex.caption}
            </Text>
            <PuzzleBoard key={puzzle.id} puzzle={puzzle} size={boardSize} outcome={outcome} onDone={setOutcome} />
            {outcome && <Text className="text-center text-sm text-muted-foreground">{OUTCOME[outcome]}</Text>}
            {outcome && (
              <PlayItOut start={solution(puzzle).at(-1)!.after} side={puzzle.fen.split(' ')[1] as Side} from={{ title: c.title, plan: c.summary }} />
            )}
          </View>
        )}

        <Button onPress={() => router.push(`/practice/${c.theme}`)}>
          <Text>Practise: {THEMES[c.theme].topic.toLowerCase()} (40 puzzles)</Text>
        </Button>
      </ScrollView>
    </>
  );
}
