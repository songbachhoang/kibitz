import { Row, Section } from '@/components/list';
import { useLevel } from '@/lib/level';
import { conceptPosition } from '@/lib/positions';
import { CONCEPTS, GROUPS } from '@lib/concepts';
import { CONCEPT_LEVEL, forLevel, LEVEL_TAG } from '@lib/levels';
import { router, Stack } from 'expo-router';
import * as React from 'react';
import { ScrollView } from 'react-native';

// Within each group, your level's ideas come first, each tagged Basics, Improving or Club.
export default function ConceptsScreen() {
  const level = useLevel();
  return (
    <>
      <Stack.Screen options={{ title: 'Concepts' }} />
      <ScrollView contentContainerClassName="gap-6 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        {GROUPS.map((group) => (
          <Section key={group} title={group}>
            {forLevel(CONCEPTS.filter((c) => c.group === group), (c) => CONCEPT_LEVEL[c.id], level).map((c, i) => (
              <Row
                key={c.id}
                first={!i}
                title={c.title}
                body={c.summary}
                position={conceptPosition(c)}
                tag={LEVEL_TAG[CONCEPT_LEVEL[c.id]]}
                onPress={() => router.push(`/concepts/${c.id}`)}
              />
            ))}
          </Section>
        ))}
      </ScrollView>
    </>
  );
}
