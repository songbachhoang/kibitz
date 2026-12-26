import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { useEndgames } from '@/lib/store';
import { useLevel } from '@/lib/level';
import { ENDGAME_GROUPS, ENDGAMES } from '@lib/endgames';
import { ENDGAME_LEVEL, forLevel, LEVEL_TAG } from '@lib/levels';
import { router, Stack } from 'expo-router';
import * as React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

// The endgame school: 25 endgames by group, each marked once you've won or held it against Stockfish.
export default function EndgamesScreen() {
  const stats = useEndgames();
  const level = useLevel();
  // Groups with your level's endgames come first; each endgame is tagged Basics, Improving or Club.
  const groups = forLevel(ENDGAME_GROUPS, (g) => ENDGAMES.find((e) => e.group === g && ENDGAME_LEVEL[e.id] === level) ? level : undefined, level);
  const done = ENDGAMES.filter((e) => stats[e.id]?.doneAt).length;
  return (
    <>
      <Stack.Screen options={{ title: 'Endgame school' }} />
      <ScrollView contentContainerClassName="gap-5 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-2">
          <Text className="text-sm text-muted-foreground">
            The endgames every player needs. Learn the idea, then play it out against Stockfish until you win or hold it.
          </Text>
          <View className="flex-row items-center gap-3">
            <Progress value={(done / ENDGAMES.length) * 100} className="h-1.5 flex-1" />
            <Text className="text-sm tabular-nums text-muted-foreground">
              {done}/{ENDGAMES.length}
            </Text>
          </View>
        </View>
        {groups.map((group) => (
          <View key={group} className="gap-2">
            <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">{group}</Text>
            <Card className="gap-0 py-1">
              {ENDGAMES.filter((e) => e.group === group).map((e, i) => {
                const s = stats[e.id];
                return (
                  <Pressable
                    key={e.id}
                    onPress={() => router.push(`/endgames/${e.id}`)}
                    className={`gap-0.5 px-4 py-3 active:bg-secondary ${i ? 'border-t border-border' : ''}`}>
                    <View className="flex-row items-center justify-between gap-3">
                      <Text className="flex-1 font-bold">{e.title}</Text>
                      <Text className={`text-sm ${s?.doneAt ? 'font-bold text-foreground' : 'text-muted-foreground'}`}>
                        {s?.doneAt ? (e.goal === 'win' ? 'Won ✓' : 'Held ✓') : e.goal === 'win' ? 'Win' : 'Hold'}
                      </Text>
                    </View>
                    <Text className="text-sm text-muted-foreground">
                      <Text className="text-sm font-bold text-muted-foreground">{LEVEL_TAG[ENDGAME_LEVEL[e.id]]} · </Text>
                      {e.summary}
                    </Text>
                  </Pressable>
                );
              })}
            </Card>
          </View>
        ))}
      </ScrollView>
    </>
  );
}
