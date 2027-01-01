import { Row, Section } from '@/components/list';
import { Text } from '@/components/ui/text';
import { startPlay, usePlayPrefs } from '@/lib/play';
import { openingPosition } from '@/lib/positions';
import { useOpeningProgress } from '@/lib/store';
import { learnLine } from '@lib/opening-lesson';
import { getOpeningLesson } from '@lib/opening-lessons';
import { numbered, OPENING_GROUPS, openingGroup, OPENINGS, type OpeningPlan } from '@lib/opening-plans';
import { Stack } from 'expo-router';
import * as React from 'react';
import { ScrollView } from 'react-native';

// Play from an opening: the board starts where the lesson's first line ends, on the lesson's side.
export default function PlayOpeningsScreen() {
  const { bot } = usePlayPrefs();
  const progress = useOpeningProgress();
  const learned = OPENINGS.filter((o) => progress[o.id]?.build);
  const row = (o: OpeningPlan, i: number) => {
    const lesson = getOpeningLesson(o.id);
    if (!lesson) return null;
    return (
      <Row
        key={o.id}
        first={i === 0}
        position={openingPosition(o.id)}
        title={o.name}
        aside={`You play ${lesson.side === 'b' ? 'Black' : 'White'}`}
        body={numbered(lesson.learn.map(([san]) => san).join(' '))}
        onPress={() =>
          startPlay({
            bot: bot.id,
            side: lesson.side,
            moves: learnLine(lesson).map((m) => m.uci),
            from: { title: `From your ${o.name} lesson`, plan: lesson.learned },
          })
        }
      />
    );
  };
  return (
    <>
      <Stack.Screen options={{ title: 'From an opening' }} />
      <ScrollView contentContainerClassName="gap-5 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <Text className="leading-6 text-muted-foreground">
          The opening moves are on the board and you play on against {bot.name}. You can change the bot before your first move.
        </Text>
        {learned.length > 0 && <Section title="The ones you’ve learned">{learned.map(row)}</Section>}
        {OPENING_GROUPS.map((group) => {
          const list = OPENINGS.filter((o) => openingGroup(o) === group && !learned.includes(o));
          return list.length ? (
            <Section key={group} title={group}>
              {list.map(row)}
            </Section>
          ) : null;
        })}
      </ScrollView>
    </>
  );
}
