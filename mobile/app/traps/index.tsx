import { Bar } from '@/components/bar';
import { Row, Section } from '@/components/list';
import { Text } from '@/components/ui/text';
import { useLevel } from '@/lib/level';
import { trapPosition } from '@/lib/positions';
import { useTraps } from '@/lib/store';
import { forLevel, LEVEL_TAG, TRAP_LEVEL } from '@lib/levels';
import { TRAP_GROUPS, TRAPS, trapGroup } from '@lib/traps';
import { router, Stack } from 'expo-router';
import * as React from 'react';
import { ScrollView, View } from 'react-native';

const IN_WORDS: Record<(typeof TRAP_GROUPS)[number], string> = {
  '1.e4 e5': 'Both king’s pawns come out',
  '1.e4, other replies': 'King’s pawn, other replies',
  '1.d4': 'Queen’s pawn first',
  'Other first moves': 'Other first moves',
};

// Trap school: well-known opening traps by first move. Each one is a puzzle: punish the mistake.
export default function TrapsScreen() {
  const progress = useTraps();
  const level = useLevel();
  const found = TRAPS.filter((t) => progress[t.id]?.found).length;
  return (
    <>
      <Stack.Screen options={{ title: 'Trap school' }} />
      <ScrollView contentContainerClassName="gap-6 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-3">
          <Text className="leading-6 text-muted-foreground">Traps club players fall into every day. Punish each one, then learn how not to fall for it.</Text>
          <View className="flex-row items-center gap-3">
            <Bar value={found / TRAPS.length} height={12} className="flex-1" label={`${found} of ${TRAPS.length} punished`} />
            <Text className="font-extrabold tabular-nums">
              {found} of {TRAPS.length}
            </Text>
          </View>
        </View>
        {TRAP_GROUPS.map((group) => {
          // Your level's traps first within each group, each tagged Basics, Improving or Club.
          const traps = forLevel(
            TRAPS.filter((t) => trapGroup(t) === group),
            (t) => TRAP_LEVEL[t.id],
            level
          );
          if (!traps.length) return null;
          return (
            <Section key={group} title={level === 'beginner' ? IN_WORDS[group] : group}>
              {traps.map((t, i) => (
                <Row
                  key={t.id}
                  first={!i}
                  title={t.name}
                  body={t.opening}
                  position={trapPosition(t)}
                  done={!!progress[t.id]?.found}
                  tag={progress[t.id]?.found ? 'Punished' : LEVEL_TAG[TRAP_LEVEL[t.id]]}
                  onPress={() => router.push(`/traps/${t.id}`)}
                />
              ))}
            </Section>
          );
        })}
      </ScrollView>
    </>
  );
}
