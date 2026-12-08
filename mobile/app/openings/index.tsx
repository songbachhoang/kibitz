import { Row, Section } from '@/components/list';
import { OPENING_GROUPS, OPENINGS, openingGroup } from '@lib/opening-plans';
import { STRUCTURES } from '@lib/structures';
import { router, Stack } from 'expo-router';
import * as React from 'react';
import { ScrollView } from 'react-native';

// The plans library: what each common opening is about, and the pawn structures the middlegame turns on.
export default function OpeningsScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Plans' }} />
      <ScrollView contentContainerClassName="gap-5 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        {OPENING_GROUPS.map((group) => (
          <Section key={group} title={group}>
            {OPENINGS.filter((o) => openingGroup(o) === group).map((o, i) => (
              <Row key={o.id} first={i === 0} title={o.name} body={o.idea} onPress={() => router.push(`/openings/${o.id}`)} />
            ))}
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
