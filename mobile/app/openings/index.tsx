import { Row, Section } from '@/components/list';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useLevel } from '@/lib/level';
import { lessonView } from '@/lib/opening-progress';
import { openingPosition } from '@/lib/positions';
import { useOpeningProgress } from '@/lib/store';
import { START_WITH } from '@lib/opening-lesson';
import { getOpeningLesson } from '@lib/opening-lessons';
import { GROUP_WORDS, getOpening, OPENING_GROUPS, openingGroup, OPENINGS, type OpeningPlan } from '@lib/opening-plans';
import { STRUCTURES } from '@lib/structures';
import { router, Stack } from 'expo-router';
import * as React from 'react';
import { ScrollView, View } from 'react-native';

// Every opening's lesson, the good first ones on top, and the pawn structures the middlegame turns on.
export default function OpeningsScreen() {
  const progress = useOpeningProgress();
  const level = useLevel();
  const row = (o: OpeningPlan, i: number, why?: string) => {
    const { done, steps } = lessonView(o.id, progress, level);
    const side = getOpeningLesson(o.id)?.side === 'b' ? 'Black' : 'White';
    return (
      <Row
        key={o.id}
        first={i === 0}
        title={o.name}
        position={openingPosition(o.id)}
        done={done === steps.length}
        progress={done && done < steps.length ? done / steps.length : undefined}
        tag={`For ${side}`}
        body={why ?? o.idea}
        onPress={() => router.push(`/openings/${o.id}`)}
      />
    );
  };
  return (
    <>
      <Stack.Screen options={{ title: 'Openings' }} />
      <ScrollView contentContainerClassName="gap-5 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-3">
          <Text className="leading-6 text-muted-foreground">
            Each lesson builds the opening move by move, shows what happens after each reply, and ends with a famous game.
          </Text>
          <Button variant="secondary" onPress={() => router.push('/lines')}>
            <Text>See what you play now</Text>
          </Button>
        </View>
        <Section title="Good first openings">{Object.entries(START_WITH).map(([id, why], i) => row(getOpening(id)!, i, why))}</Section>
        {OPENING_GROUPS.map((group) => (
          <Section key={group} title={level === 'beginner' ? GROUP_WORDS[group] : group}>
            {OPENINGS.filter((o) => openingGroup(o) === group).map((o, i) => row(o, i))}
          </Section>
        ))}
        <Section title="Pawn structures">
          {STRUCTURES.map((s, i) => (
            <Row key={s.id} first={i === 0} title={s.name} body={s.summary} position={s.example} onPress={() => router.push(`/structures/${s.id}`)} />
          ))}
        </Section>
      </ScrollView>
    </>
  );
}
