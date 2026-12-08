import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { APP_NAME } from '@/lib/brand';
import { useDeck, useGames, usePractice, useTraps } from '@/lib/store';
import { CONCEPTS, conceptFor } from '@lib/concepts';
import { ENDGAMES } from '@lib/endgames';
import { THEMES } from '@lib/lesson';
import { findPattern } from '@lib/pattern';
import { LICHESS_THEMES } from '@lib/practice';
import type { Theme } from '@lib/positional';
import { deckStatus, whenDue } from '@lib/srs';
import { TRAPS } from '@lib/traps';
import { router, Stack } from 'expo-router';
import * as React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

// Everything that comes after the lessons: your pattern across games, the review deck of your own
// turning points, practice puzzles by theme, and the concept library.
const THEME_LIST = Object.keys(LICHESS_THEMES) as Theme[];
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export default function TrainScreen() {
  const deck = useDeck();
  const games = useGames();
  const practice = usePractice();
  const traps = useTraps();
  const trapsFound = TRAPS.filter((t) => traps[t.id]?.found).length;
  const now = Date.now();
  const { due, upcoming, next } = deckStatus(deck, now);
  const pattern = findPattern(games);

  return (
    <>
      <Stack.Screen options={{ title: 'Training' }} />
      <ScrollView contentContainerClassName="gap-4 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <Card className="gap-3 py-4">
          <CardHeader className="px-4">
            <Text className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Your pattern</Text>
            {!pattern.ready ? (
              <CardDescription>
                Make lessons from {plural(pattern.need, 'more game')} to see what keeps costing you. One bad game isn't a pattern.
              </CardDescription>
            ) : pattern.theme ? (
              <>
                <CardTitle>{THEMES[pattern.theme].noun}</CardTitle>
                <CardDescription>
                  Cost you in {pattern.games} of your last {pattern.of} games ({plural(pattern.slips, 'slip')}).
                </CardDescription>
              </>
            ) : (
              <CardDescription>Nothing repeats across your last {pattern.of} games. Keep going.</CardDescription>
            )}
          </CardHeader>
          {pattern.ready && pattern.theme && (
            <CardContent className="gap-2 px-4">
              <Text className="text-sm">{THEMES[pattern.theme].principle}</Text>
              <View className="flex-row gap-2">
                <Button variant="outline" size="sm" className="flex-1" onPress={() => router.push(`/concepts/${conceptFor(pattern.theme!).id}`)}>
                  <Text>Read</Text>
                </Button>
                <Button size="sm" className="flex-1" onPress={() => router.push(`/practice/${pattern.theme}`)}>
                  <Text>Practise</Text>
                </Button>
              </View>
            </CardContent>
          )}
        </Card>

        <Card className="gap-3 py-4">
          <CardHeader className="px-4">
            <Text className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Your turning points</Text>
            <CardTitle>{due.length ? `${plural(due.length, 'position')} to review` : 'Nothing to review today'}</CardTitle>
            <CardDescription>
              {deck.length === 0
                ? 'The moments you replay in a lesson come back here, spaced out so they stick.'
                : due.length
                  ? 'Positions from your own games, at the moment they went wrong.'
                  : `Next review ${whenDue(next!, now)} (${plural(upcoming.filter((c) => c.due === next).length, 'position')}).`}
            </CardDescription>
          </CardHeader>
          {deck.length > 0 && (
            <CardContent className="px-4">
              {due.length ? (
                <Button onPress={() => router.push('/review')}>
                  <Text>Start review</Text>
                </Button>
              ) : (
                <Button variant="outline" onPress={() => router.push('/review?early=1')}>
                  <Text>Review early</Text>
                </Button>
              )}
            </CardContent>
          )}
        </Card>

        <View className="gap-2">
          <Text className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Practise by theme</Text>
          <Card className="gap-0 py-1">
            {THEME_LIST.map((t, i) => {
              const done = practice[t]?.solved.length ?? 0;
              return (
                <Pressable
                  key={t}
                  onPress={() => router.push(`/practice/${t}`)}
                  className={`gap-1.5 px-4 py-3 active:bg-secondary ${i ? 'border-t border-border' : ''}`}>
                  <View className="flex-row justify-between">
                    <Text className="font-medium">{THEMES[t].topic}</Text>
                    <Text className="text-sm tabular-nums text-muted-foreground">{done}/40</Text>
                  </View>
                  {done > 0 && <Progress value={(done / 40) * 100} className="h-1" />}
                </Pressable>
              );
            })}
          </Card>
          <Text className="text-xs text-muted-foreground">Practice puzzles from the Lichess puzzle database (CC0).</Text>
        </View>

        <Button variant="outline" onPress={() => router.push('/endgames')}>
          <Text>Endgame school · {ENDGAMES.length} endgames</Text>
        </Button>
        <Button variant="outline" onPress={() => router.push('/traps')}>
          <Text>
            Trap school · {trapsFound}/{TRAPS.length} punished
          </Text>
        </Button>
        <Button variant="outline" onPress={() => router.push('/concepts')}>
          <Text>Concept library · {CONCEPTS.length} ideas</Text>
        </Button>
        <Button variant="outline" onPress={() => router.push('/drill')}>
          <Text>Opening trainer</Text>
        </Button>
        <Button variant="outline" onPress={() => router.push('/openings')}>
          <Text>Openings and pawn structures</Text>
        </Button>
        <Button variant="ghost" onPress={() => router.push('/about')}>
          <Text>About {APP_NAME}</Text>
        </Button>
      </ScrollView>
    </>
  );
}
