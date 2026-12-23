import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { usePath, type UnitView } from '@/lib/basics-progress';
import { router } from 'expo-router';
import * as React from 'react';
import { Pressable, View } from 'react-native';

// The Start here path for players who are just starting: the next step large, then every unit.

/** The next step on the path, large, with a Continue button. Nothing once the path is done. */
export function NextStepCard() {
  const path = usePath();
  if (!path.next) return null;
  const { unit, item, index } = path.next;
  return (
    <Card className="gap-3 border-primary py-4">
      <CardHeader className="gap-1 px-4">
        <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">Start here · next step</Text>
        <CardTitle>{item.title}</CardTitle>
        <CardDescription>
          Unit {index + 1} · {unit.unit.title} · {unit.done} of {unit.total} done
        </CardDescription>
      </CardHeader>
      <View className="gap-3 px-4">
        <Progress value={(path.done / path.total) * 100} className="h-1.5" />
        <Button onPress={() => router.push(item.href)}>
          <Text>{path.done === 0 ? 'Start' : 'Continue'}</Text>
        </Button>
      </View>
    </Card>
  );
}

/** Every unit with its progress; tap one to see its steps. */
export function UnitList({ units }: { units: UnitView[] }) {
  return (
    <Card className="gap-0 py-1">
      {units.map((u, i) => (
        <Pressable
          key={u.unit.id}
          onPress={() => router.push(`/basics/${u.unit.id}`)}
          accessibilityRole="button"
          className={`gap-1.5 px-4 py-3 active:bg-secondary ${i ? 'border-t border-border' : ''}`}>
          <View className="flex-row justify-between gap-3">
            <Text className="flex-1 font-bold">
              {i + 1}. {u.unit.title}
            </Text>
            <Text className="text-sm tabular-nums text-muted-foreground">{u.done === u.total ? 'Done ✓' : `${u.done}/${u.total}`}</Text>
          </View>
          {u.done > 0 && u.done < u.total && <Progress value={(u.done / u.total) * 100} className="h-1" />}
        </Pressable>
      ))}
    </Card>
  );
}

/** The whole path: next step and units, as on the beginner's Home and the Start here screen. */
export function StartHere() {
  const path = usePath();
  return (
    <View className="gap-3">
      <NextStepCard />
      {path.finished && (
        <Card className="gap-1 px-4 py-4">
          <CardTitle>You've finished Start here</CardTitle>
          <CardDescription>Ready for more? Switch to Improving in Settings: your pattern and puzzles by theme come first.</CardDescription>
        </Card>
      )}
      <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">Start here</Text>
      <UnitList units={path.units} />
    </View>
  );
}
