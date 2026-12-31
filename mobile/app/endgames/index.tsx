import { Bar } from '@/components/bar';
import { Row, Section } from '@/components/list';
import { Text } from '@/components/ui/text';
import { useLevel } from '@/lib/level';
import { endgamePosition } from '@/lib/positions';
import { useEndgames } from '@/lib/store';
import { ENDGAME_GROUPS, ENDGAMES } from '@lib/endgames';
import { ENDGAME_LEVEL, forLevel, LEVEL_TAG } from '@lib/levels';
import { router, Stack } from 'expo-router';
import * as React from 'react';
import { ScrollView, View } from 'react-native';

// The endgame school: 25 endgames by group, each marked once you've won or held it against Stockfish.
export default function EndgamesScreen() {
  const stats = useEndgames();
  const level = useLevel();
  // Groups with your level's endgames come first; each endgame is tagged Basics, Improving or Club.
  const groups = forLevel(ENDGAME_GROUPS, (g) => (ENDGAMES.find((e) => e.group === g && ENDGAME_LEVEL[e.id] === level) ? level : undefined), level);
  const done = ENDGAMES.filter((e) => stats[e.id]?.doneAt).length;
  return (
    <>
      <Stack.Screen options={{ title: 'Endgame school' }} />
      <ScrollView contentContainerClassName="gap-6 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-3">
          <Text className="leading-6 text-muted-foreground">Learn the idea, then play it out against Stockfish until you win or hold it.</Text>
          <View className="flex-row items-center gap-3">
            <Bar value={done / ENDGAMES.length} height={12} className="flex-1" label={`${done} of ${ENDGAMES.length} done`} />
            <Text className="font-extrabold tabular-nums">
              {done} of {ENDGAMES.length}
            </Text>
          </View>
        </View>
        {groups.map((group) => (
          <Section key={group} title={group}>
            {ENDGAMES.filter((e) => e.group === group).map((e, i) => {
              const s = stats[e.id];
              return (
                <Row
                  key={e.id}
                  first={!i}
                  title={e.title}
                  body={e.summary}
                  position={endgamePosition(e)}
                  done={!!s?.doneAt}
                  tag={s?.doneAt ? (e.goal === 'win' ? 'Won' : 'Held') : e.goal === 'win' ? 'Win it' : 'Hold the draw'}
                  aside={s?.doneAt ? undefined : LEVEL_TAG[ENDGAME_LEVEL[e.id]]}
                  onPress={() => router.push(`/endgames/${e.id}`)}
                />
              );
            })}
          </Section>
        ))}
      </ScrollView>
    </>
  );
}
