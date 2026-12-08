import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { useTraps } from '@/lib/store';
import { useLevel } from '@/lib/level';
import { forLevel, LEVEL_TAG, TRAP_LEVEL } from '@lib/levels';
import { TRAP_GROUPS, TRAPS, trapGroup } from '@lib/traps';
import { router, Stack } from 'expo-router';
import * as React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

// Trap school: well-known opening traps by first move. Each one is a puzzle: punish the mistake.
export default function TrapsScreen() {
  const progress = useTraps();
  const level = useLevel();
  const found = TRAPS.filter((t) => progress[t.id]?.found).length;
  return (
    <>
      <Stack.Screen options={{ title: 'Trap school' }} />
      <ScrollView contentContainerClassName="gap-5 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-2">
          <Text className="text-muted-foreground">
            Opening traps club players fall into every day. Punish each one on the board, then learn how not to fall for it.
          </Text>
          <View className="flex-row justify-between">
            <Text className="text-sm font-medium">Traps you've punished</Text>
            <Text className="text-sm tabular-nums text-muted-foreground">
              {found}/{TRAPS.length}
            </Text>
          </View>
          <Progress value={(found / TRAPS.length) * 100} className="h-1" />
        </View>
        {TRAP_GROUPS.map((group) => {
          // Your level's traps first within each group, each tagged Basics, Improving or Club.
          const traps = forLevel(TRAPS.filter((t) => trapGroup(t) === group), (t) => TRAP_LEVEL[t.id], level);
          if (!traps.length) return null;
          return (
            <View key={group} className="gap-2">
              <Text className="text-sm font-semibold text-muted-foreground">{group}</Text>
              <Card className="gap-0 py-1">
                {traps.map((t, i) => (
                  <Pressable
                    key={t.id}
                    onPress={() => router.push(`/traps/${t.id}`)}
                    className={`gap-0.5 px-4 py-3 active:bg-secondary ${i ? 'border-t border-border' : ''}`}>
                    <View className="flex-row justify-between gap-2">
                      <Text className="flex-1 font-medium">{t.name}</Text>
                      {progress[t.id]?.found && <Text className="text-sm text-muted-foreground">✓ punished</Text>}
                    </View>
                    <Text className="text-sm text-muted-foreground">
                      <Text className="text-sm font-medium text-muted-foreground">{LEVEL_TAG[TRAP_LEVEL[t.id]]} · </Text>
                      {t.opening}
                    </Text>
                  </Pressable>
                ))}
              </Card>
            </View>
          );
        })}
      </ScrollView>
    </>
  );
}
