import { TaskView } from '@/components/basics-task';
import { Stars } from '@/components/game-ui';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { recordLesson } from '@/lib/store';
import { getLesson, lessonBest, lessonStars, nextLesson, unitOf, UNITS } from '@lib/basics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';

// A Start here lesson: the idea in a sentence or two, then its tasks on the board, one at a time.
export default function BasicsLessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lesson = getLesson(id);
  const { width } = useWindowDimensions();
  const boardSize = Math.floor((width - 32) / 8) * 8;
  const [step, setStep] = React.useState(0);
  const [done, setDone] = React.useState<Record<number, boolean>>({});
  // The fewest moves for each task that counts them, this time through.
  const [counted, setCounted] = React.useState<Record<number, number>>({});
  const scroll = React.useRef<ScrollView>(null);

  if (!lesson) {
    return (
      <View className="flex-1 items-center justify-center p-6">
        <Stack.Screen options={{ title: 'Lesson' }} />
        <Text className="text-muted-foreground">This lesson isn't on the path.</Text>
      </View>
    );
  }

  const unit = unitOf(lesson.id)!;
  const unitNo = UNITS.indexOf(unit) + 1;
  const lessons = unit.items.flatMap((i) => (i.kind === 'lesson' ? [i.lesson] : []));
  const index = lessons.findIndex((l) => l.id === lesson.id);
  const total = lesson.tasks.length;
  const finished = step >= total;
  const task = lesson.tasks[step];
  const next = nextLesson(lesson.id);
  const nextInUnit = next && unitOf(next.id) === unit;

  const sum = (c: Record<number, number>) => Object.values(c).reduce((a, b) => a + b, 0) || undefined;
  const best = lessonBest(lesson);
  const moves = sum(counted);
  const stars = lessonStars(lesson, moves);

  function taskDone(n?: number) {
    const now = n === undefined ? counted : { ...counted, [step]: Math.min(n, counted[step] ?? Infinity) };
    setCounted(now);
    setDone((d) => ({ ...d, [step]: true }));
    if (step === total - 1) recordLesson(lesson!.id, sum(now));
    // The next button appears under the board, off the bottom of most phones.
    setTimeout(() => scroll.current?.scrollToEnd(), 100);
  }

  function go(to: number) {
    if (to === 0) {
      setDone({});
      setCounted({});
    }
    setStep(to);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }

  return (
    <>
      <Stack.Screen options={{ title: unit.title }} />
      <ScrollView ref={scroll} contentContainerClassName="gap-4 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-2">
          <Text className="text-xs text-muted-foreground">
            Unit {unitNo} · Lesson {index + 1} of {lessons.length}
          </Text>
          <Progress value={(Math.min(step + (done[step] ? 1 : 0), total) / total) * 100} />
        </View>
        <View className="gap-2">
          <Text className="text-2xl font-black tracking-tight">{lesson.title}</Text>
          <Text className="text-base leading-6">{lesson.idea}</Text>
        </View>

        {!finished && task && (
          <>
            {total > 1 && (
              <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">
                Task {step + 1} of {total}
              </Text>
            )}
            <TaskView key={`${lesson.id}:${step}`} task={task} size={boardSize} onDone={taskDone} />
            {done[step] && (
              <Button onPress={() => go(step + 1)}>
                <Text>{step === total - 1 ? 'Finish' : 'Next task'}</Text>
              </Button>
            )}
          </>
        )}

        {finished && (
          <>
            <Card className="gap-1 px-4 py-4">
              {!!stars && (
                <View className="items-center gap-2 pb-3">
                  <Stars count={stars} size={40} pop />
                  <Text className="text-center text-sm text-muted-foreground">
                    {stars === 3
                      ? `${moves} moves in all: the shortest way.`
                      : `${moves} moves in all. The shortest way is ${best}: do it again for three stars.`}
                  </Text>
                </View>
              )}
              <CardTitle>{lesson.title}: done ✓</CardTitle>
              <CardDescription>{nextInUnit ? `Next: ${next!.title}.` : `That's the end of unit ${unitNo}.`}</CardDescription>
            </Card>
            {nextInUnit ? (
              <Button onPress={() => router.replace(`/basics/lesson/${next!.id}`)}>
                <Text>Next lesson</Text>
              </Button>
            ) : (
              <Button onPress={() => router.replace(UNITS[unitNo] ? `/basics/${UNITS[unitNo].id}` : '/basics')}>
                <Text>{UNITS[unitNo] ? `On to unit ${unitNo + 1}` : 'Back to Start here'}</Text>
              </Button>
            )}
            <Button variant="outline" onPress={() => go(0)}>
              <Text>Do it again</Text>
            </Button>
          </>
        )}
      </ScrollView>
    </>
  );
}
