import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { useGames } from '@/lib/store';
import { conceptFor } from '@lib/concepts';
import { THEMES } from '@lib/lesson';
import { findPattern } from '@lib/pattern';
import { router } from 'expo-router';
import * as React from 'react';
import { View } from 'react-native';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** What keeps costing you across the last games you reviewed, with a way to read up and practise it. */
export function PatternCard() {
  const pattern = findPattern(useGames());
  return (
    <Card className="gap-3 py-4">
      <CardHeader className="px-4">
        <Text className="text-xs font-extrabold uppercase tracking-widest text-muted-foreground">Your pattern</Text>
        {!pattern.ready ? (
          <CardDescription>
            Open the review of {plural(pattern.need, 'more game')} to see what keeps costing you. One bad game isn't a pattern.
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
  );
}

