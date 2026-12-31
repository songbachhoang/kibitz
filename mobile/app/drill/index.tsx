import { Row, Section } from '@/components/list';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { useLevel } from '@/lib/level';
import { useDrills, useGames } from '@/lib/store';
import { GROUP_WORDS, OPENING_GROUPS, OPENINGS, openingGroup } from '@lib/opening-plans';
import { isLearned, linesFor, moveLabel, shortName, yourExits } from '@lib/opening-trainer';
import { router, Stack } from 'expo-router';
import * as React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

// The opening trainer: where your own games left the book, and every opening's main lines to drill.
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const SHOWN = 6;

export default function TrainerScreen() {
  const games = useGames();
  const drills = useDrills();
  const beginner = useLevel() === 'beginner';
  const exits = React.useMemo(() => yourExits(games), [games]);
  const { counts } = exits;
  const learned = (id: string) => linesFor(id).filter((l) => isLearned(l, drills[`${l.id}:w`]) || isLearned(l, drills[`${l.id}:b`])).length;

  return (
    <>
      <Stack.Screen options={{ title: 'Opening trainer' }} />
      <ScrollView contentContainerClassName="gap-5 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <Card className="gap-3 py-4">
          <CardHeader className="px-4">
            <Text className="text-[19px] font-black leading-6 tracking-tight">Your exits</Text>
            {exits.games === 0 ? (
              <CardDescription>Make lessons from your games: the moves where you left the book show up here, ready to drill.</CardDescription>
            ) : counts.yours === 0 ? (
              <>
                <CardTitle>You stayed in the book</CardTitle>
                <CardDescription>
                  In {plural(exits.games, 'lesson game')} you never left the book first.
                  {counts['ran-out'] ? ` ${counts['ran-out']} went past the end of a known line.` : ''}
                </CardDescription>
              </>
            ) : (
              <>
                <CardTitle>
                  You left the book in {counts.yours} of {plural(exits.games, 'game')}
                </CardTitle>
                <CardDescription>Tap one to find the book move there and play on from it.</CardDescription>
              </>
            )}
          </CardHeader>
          {exits.groups.length > 0 && (
            <CardContent className="gap-0 px-0">
              {exits.groups.slice(0, SHOWN).map((g) => (
                <Pressable
                  key={g.key}
                  onPress={() => router.push(`/drill/exit/${g.key}`)}
                  className="gap-0.5 border-t border-border px-4 py-3 active:bg-secondary">
                  <Text className="font-bold">
                    You left the book at move {Math.floor(g.exit.ply / 2) + 1} in {plural(g.games.length, 'game')}
                  </Text>
                  <Text className="text-sm text-muted-foreground" numberOfLines={2}>
                    {g.opening ?? 'Opening'} · you played {g.played.map((san) => moveLabel(g.exit.ply, san)).join(', ')}
                  </Text>
                </Pressable>
              ))}
            </CardContent>
          )}
        </Card>

        <View className="gap-1">
          <Text className="text-2xl font-black tracking-tight">Drill an opening</Text>
          <Text className="text-sm text-muted-foreground">Pick a side and play its moves from memory. The board answers with the other side's.</Text>
        </View>
        {OPENING_GROUPS.map((group) => (
          <Section key={group} title={beginner ? GROUP_WORDS[group] : group}>
            {OPENINGS.filter((o) => openingGroup(o) === group).map((o, i) => {
              const lines = linesFor(o.id);
              return (
                <Row
                  key={o.id}
                  first={i === 0}
                  title={o.name}
                  aside={`${learned(o.id)}/${lines.length}`}
                  body={lines.map(shortName).join(' · ')}
                  onPress={() => router.push(`/drill/${o.id}`)}
                />
              );
            })}
          </Section>
        ))}
        <Text className="text-xs text-muted-foreground">
          Lines from the Lichess opening list, carried on along the moves Lichess's top players play most (both CC0). A line counts as learned after one run
          with no wrong move.
        </Text>
      </ScrollView>
    </>
  );
}
