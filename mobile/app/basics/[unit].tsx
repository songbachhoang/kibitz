import { Stars } from '@/components/game-ui';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { usePath } from '@/lib/basics-progress';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

// One unit of the Start here path: its steps in order, each ticked once done.
export default function UnitScreen() {
  const { unit: id } = useLocalSearchParams<{ unit: string }>();
  const path = usePath();
  const index = path.units.findIndex((u) => u.unit.id === id);
  const u = path.units[index];
  if (!u) {
    return (
      <View className="flex-1 items-center justify-center p-6">
        <Stack.Screen options={{ title: 'Start here' }} />
        <Text className="text-muted-foreground">This unit isn't on the path.</Text>
      </View>
    );
  }
  return (
    <>
      <Stack.Screen options={{ title: `Unit ${index + 1}` }} />
      <ScrollView contentContainerClassName="gap-4 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-1">
          <Text className="text-2xl font-black tracking-tight">{u.unit.title}</Text>
          <Text className="text-muted-foreground">{u.unit.summary}</Text>
        </View>
        <Card className="gap-0 py-1">
          {u.items.map((item, i) => (
            <Pressable
              key={item.key}
              onPress={() => router.push(item.href)}
              accessibilityRole="button"
              className={`flex-row items-center gap-3 px-4 py-3 active:bg-secondary ${i ? 'border-t border-border' : ''}`}>
              <View className={`size-6 items-center justify-center rounded-full border ${item.done ? 'border-primary bg-primary' : 'border-border'}`}>
                <Text className={`text-xs font-semibold ${item.done ? 'text-primary-foreground' : 'text-muted-foreground'}`}>{item.done ? '✓' : i + 1}</Text>
              </View>
              <Text className="flex-1 font-bold">{item.title}</Text>
              {item.stars !== undefined && <Stars count={item.stars} />}
              {item.aside && <Text className="text-sm tabular-nums text-muted-foreground">{item.aside}</Text>}
            </Pressable>
          ))}
        </Card>
        {u.items.some((i) => i.stars !== undefined) && (
          <Text className="text-xs text-muted-foreground">Three stars: every pawn taken in the fewest moves. Do a lesson again to win more.</Text>
        )}
        {u.items.some((i) => i.key.startsWith('easy:')) && (
          <Text className="text-xs text-muted-foreground">A puzzle set counts as done after 10 solved; the rest are there for practice.</Text>
        )}
      </ScrollView>
    </>
  );
}
