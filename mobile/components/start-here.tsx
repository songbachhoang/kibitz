import { Bar } from '@/components/bar';
import { MiniBoard } from '@/components/board/mini';
import { Row, Section } from '@/components/list';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Panel } from '@/components/ui/raised';
import { Text } from '@/components/ui/text';
import { usePath, type UnitView } from '@/lib/basics-progress';
import { stepByKey, stepPosition } from '@/lib/positions';
import { router } from 'expo-router';
import * as React from 'react';
import { View } from 'react-native';

// The Start here path for players who are just starting: the next step large, then every unit.

/** The next step on the path, large, with a Continue button. Nothing once the path is done. */
export function NextStepCard() {
  const path = usePath();
  if (!path.next) return null;
  const { unit, item, index } = path.next;
  const at = stepPosition(stepByKey(item.key));
  return (
    <Panel tone="primary" className="gap-3.5">
      <View className="flex-row items-center gap-3.5">
        {at ? <MiniBoard {...at} size={104} radius={12} /> : null}
        <View className="flex-1 gap-1">
          <Text className="text-[13px] font-extrabold text-primary">
            Unit {index + 1} · {unit.unit.title}
          </Text>
          <Text className="text-[20px] font-black leading-6">{item.title}</Text>
        </View>
      </View>
      <View className="flex-row items-center gap-3">
        <Bar value={path.done / path.total} height={10} className="flex-1" label={`${path.done} of ${path.total} steps done`} />
        <Text className="text-[13px] font-extrabold tabular-nums">
          {path.done} of {path.total}
        </Text>
      </View>
      <Button onPress={() => router.push(item.href)}>
        <Text>{path.done === 0 ? 'Start' : 'Continue'}</Text>
      </Button>
    </Panel>
  );
}

/** Every unit with its progress; tap one to see its steps. */
export function UnitList({ units }: { units: UnitView[] }) {
  return (
    <Section title="All units">
      {units.map((u, i) => (
        <Row
          key={u.unit.id}
          first={!i}
          title={`${i + 1}. ${u.unit.title}`}
          body={u.unit.summary}
          position={stepPosition(u.unit.items[0])}
          done={u.done === u.total}
          aside={u.done && u.done < u.total ? `${u.done} of ${u.total}` : undefined}
          progress={u.done < u.total ? u.done / u.total : undefined}
          onPress={() => router.push(`/basics/${u.unit.id}`)}
        />
      ))}
    </Section>
  );
}

/** The whole path: next step and units, as on the beginner's Home and the Start here screen. */
export function StartHere() {
  const path = usePath();
  return (
    <View className="gap-5">
      <NextStepCard />
      {path.finished && (
        <Card className="gap-1 px-4 py-4">
          <CardTitle>You've finished Start here</CardTitle>
          <CardDescription>Ready for more? Switch to Improving in Settings: your pattern and puzzles by theme come first.</CardDescription>
        </Card>
      )}
      <UnitList units={path.units} />
    </View>
  );
}
