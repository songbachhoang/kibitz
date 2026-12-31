import { Footer, ResultBanner, SectionTitle } from '@/components/game-ui';
import { Figure, Page, Points, Prose, usePageBoard } from '@/components/page';
import { PlayItOut } from '@/components/play-it-out';
import { PuzzleBoard } from '@/components/puzzle-board';
import { StageEmpty } from '@/components/stage';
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
import { View } from 'react-native';

// One idea: what it is, how to spot it, an example on the board (a real puzzle to try, for the
// tactics), and the theme's 40 practice puzzles.
export default function ConceptScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = getConcept(id);
  const size = usePageBoard();
  const [outcome, setOutcome] = React.useState<Grade>();
  const ex = c?.example;
  const puzzle = React.useMemo(() => (ex && 'puzzleTag' in ex ? exampleFor(ex.puzzleTag) : undefined), [ex]);
  // Reading a page counts on the Start here path (Basics units link to concept pages).
  React.useEffect(() => {
    if (c) recordLesson(conceptKey(c.id));
  }, [c]);

  if (!c) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <StageEmpty>This idea isn't in the library.</StageEmpty>
      </>
    );
  }
  const black = puzzle?.fen.split(' ')[1] === 'b';

  return (
    <View className="flex-1">
      <Stack.Screen options={{ title: c.group }} />
      <Page title={c.title} summary={c.summary}>
        {ex && 'fen' in ex && (
          <Figure caption={ex.caption}>
            <StaticBoard fen={ex.fen} squares={ex.squares ?? []} size={size} />
          </Figure>
        )}
        <Prose>{c.body}</Prose>
        <Points title="How to spot it" items={c.spot} />
        {ex && 'puzzleTag' in ex && puzzle && (
          <View className="gap-3">
            <View className="gap-1">
              <SectionTitle className="mt-0">Try it</SectionTitle>
              <Text className="text-[16px] leading-[22px] text-muted-foreground">
                {black ? 'Black' : 'White'} to play. {ex.caption}
              </Text>
            </View>
            <PuzzleBoard key={puzzle.id} puzzle={puzzle} size={size} outcome={outcome} onDone={setOutcome} />
            {outcome && (
              <>
                <ResultBanner grade={outcome} />
                <PlayItOut start={solution(puzzle).at(-1)!.after} side={puzzle.fen.split(' ')[1] as Side} from={{ title: c.title, plan: c.summary }} />
              </>
            )}
          </View>
        )}
      </Page>
      <Footer>
        <Button className="flex-1" onPress={() => router.push(`/practice/${c.theme}`)}>
          <Text numberOfLines={1}>Practise {THEMES[c.theme].topic.toLowerCase()}</Text>
        </Button>
      </Footer>
    </View>
  );
}
