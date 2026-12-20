import { PlanList } from '@/components/plan-list';
import { StaticBoard } from '@/components/static-board';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { OPENINGS } from '@lib/opening-plans';
import { getStructure } from '@lib/structures';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { Platform, ScrollView, useWindowDimensions, View } from 'react-native';

const SERIF = { fontFamily: Platform.select({ ios: 'Georgia', default: 'serif' }) };

export default function StructureScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = getStructure(id);
  const { width } = useWindowDimensions();
  const boardSize = Math.floor((width - 32) / 8) * 8;

  if (!s) {
    return (
      <View className="flex-1 items-center justify-center p-6">
        <Stack.Screen options={{ title: 'Structure' }} />
        <Text className="text-muted-foreground">This structure isn't in the library.</Text>
      </View>
    );
  }
  const openings = OPENINGS.filter((o) => o.structures?.includes(s.id));

  return (
    <>
      <Stack.Screen options={{ title: 'Pawn structure' }} />
      <ScrollView contentContainerClassName="gap-4 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <Text className="text-2xl font-semibold tracking-tight">{s.name}</Text>
        <Text style={SERIF} className="text-base leading-6">
          {s.summary}
        </Text>
        <StaticBoard fen={s.example.fen} squares={s.example.squares} size={boardSize} />
        {'both' in s.plans ? (
          <PlanList title="Plans for both sides" items={s.plans.both} />
        ) : (
          <>
            <Text className="text-sm text-muted-foreground">The plans with it are for {s.owner}.</Text>
            <PlanList title="Plans with it" items={s.plans.owner} />
            <PlanList title="Plans against it" items={s.plans.other} />
          </>
        )}
        {openings.length > 0 && (
          <View className="gap-2">
            <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">Openings where it comes up</Text>
            {openings.map((o) => (
              <Button key={o.id} variant="outline" onPress={() => router.push(`/openings/${o.id}`)}>
                <Text>{o.name}</Text>
              </Button>
            ))}
          </View>
        )}
      </ScrollView>
    </>
  );
}
