import { Row, Section } from '@/components/list';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useLevel } from '@/lib/level';
import { lessonView } from '@/lib/opening-progress';
import { useOpeningProgress } from '@/lib/store';
import { FIRST_OPENINGS } from '@lib/opening-lesson';
import { getOpeningLesson } from '@lib/opening-lessons';
import { getOpening, OPENING_GROUPS, openingGroup, OPENINGS, type OpeningPlan } from '@lib/opening-plans';
import { STRUCTURES } from '@lib/structures';
import { router, Stack } from 'expo-router';
import * as React from 'react';
import { ScrollView, View } from 'react-native';

// Every opening's lesson, the good first ones on top, and the pawn structures the middlegame turns on.
export default function OpeningsScreen() {
  const progress = useOpeningProgress();
  const level = useLevel();
  const row = (o: OpeningPlan, i: number) => {
    const { done, steps } = lessonView(o.id, progress, level);
    const side = getOpeningLesson(o.id)?.side === 'b' ? 'Black' : 'White';
    return (
      <Row
        key={o.id}
        first={i === 0}
        title={o.name}
        aside={done ? (done === steps.length ? 'Learned ✓' : `${done}/${steps.length}`) : side}
        body={o.idea}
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
          <Button variant="outline" onPress={() => router.push('/lines')}>
            <Text>Your openings: what you play now, and what to fix</Text>
          </Button>
        </View>
        <Section title="Good first openings">{FIRST_OPENINGS.map((id, i) => row(getOpening(id)!, i))}</Section>
        {OPENING_GROUPS.map((group) => (
          <Section key={group} title={group}>
            {OPENINGS.filter((o) => openingGroup(o) === group).map(row)}
          </Section>
        ))}
        <Section title="Pawn structures">
          {STRUCTURES.map((s, i) => (
            <Row key={s.id} first={i === 0} title={s.name} body={s.summary} onPress={() => router.push(`/structures/${s.id}`)} />
          ))}
        </Section>
      </ScrollView>
    </>
  );
}
