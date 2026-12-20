import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { useLevel } from '@/lib/level';
import { CONCEPTS, GROUPS } from '@lib/concepts';
import { CONCEPT_LEVEL, forLevel, LEVEL_TAG } from '@lib/levels';
import { router, Stack } from 'expo-router';
import * as React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

// Within each group, your level's ideas come first, each tagged Basics, Improving or Club.
export default function ConceptsScreen() {
  const level = useLevel();
  return (
    <>
      <Stack.Screen options={{ title: 'Concepts' }} />
      <ScrollView contentContainerClassName="gap-5 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        {GROUPS.map((group) => (
          <View key={group} className="gap-2">
            <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">{group}</Text>
            <Card className="gap-0 py-1">
              {forLevel(CONCEPTS.filter((c) => c.group === group), (c) => CONCEPT_LEVEL[c.id], level).map((c, i) => (
                <Pressable
                  key={c.id}
                  onPress={() => router.push(`/concepts/${c.id}`)}
                  className={`gap-0.5 px-4 py-3 active:bg-secondary ${i ? 'border-t border-border' : ''}`}>
                  <Text className="font-bold">{c.title}</Text>
                  <Text className="text-sm text-muted-foreground">
                    <Text className="text-sm font-bold text-muted-foreground">{LEVEL_TAG[CONCEPT_LEVEL[c.id]]} · </Text>
                    {c.summary}
                  </Text>
                </Pressable>
              ))}
            </Card>
          </View>
        ))}
      </ScrollView>
    </>
  );
}
