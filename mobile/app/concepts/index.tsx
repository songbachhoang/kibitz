import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { CONCEPTS, GROUPS } from '@lib/concepts';
import { router, Stack } from 'expo-router';
import * as React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

export default function ConceptsScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Concepts' }} />
      <ScrollView contentContainerClassName="gap-5 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        {GROUPS.map((group) => (
          <View key={group} className="gap-2">
            <Text className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{group}</Text>
            <Card className="gap-0 py-1">
              {CONCEPTS.filter((c) => c.group === group).map((c, i) => (
                <Pressable
                  key={c.id}
                  onPress={() => router.push(`/concepts/${c.id}`)}
                  className={`gap-0.5 px-4 py-3 active:bg-secondary ${i ? 'border-t border-border' : ''}`}>
                  <Text className="font-medium">{c.title}</Text>
                  <Text className="text-sm text-muted-foreground">{c.summary}</Text>
                </Pressable>
              ))}
            </Card>
          </View>
        ))}
      </ScrollView>
    </>
  );
}
