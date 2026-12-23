import { LessonGame } from '@/components/lesson-game';
import { LessonLine } from '@/components/lesson-line';
import { PlayItOut } from '@/components/play-it-out';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { noteOpened } from '@/lib/activity';
import { useLevel } from '@/lib/level';
import { useLessonView } from '@/lib/opening-progress';
import { recordOpeningStep } from '@/lib/store';
import { branchLine, gameLine, learnLine } from '@lib/opening-lesson';
import { getOpeningLesson } from '@lib/opening-lessons';
import { getOpening } from '@lib/opening-plans';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { View } from 'react-native';

// One step of an opening lesson: building the opening, one reply, or the famous game. The steps and
// your progress are on the opening's page (openings/[id].tsx).
export default function LearnScreen() {
  const { id, step: wanted, memory } = useLocalSearchParams<{ id: string; step?: string; memory?: string }>();
  const lesson = getOpeningLesson(id);
  const opening = getOpening(id);
  const beginner = useLevel() === 'beginner';
  const { steps, next } = useLessonView(id);
  const [key, setKey] = React.useState(wanted ?? next?.key ?? 'build');
  const step = steps.find((s) => s.key === key);
  const line = React.useMemo(() => {
    if (!lesson || !step) return [];
    return step.branch ? branchLine(lesson, step.branch) : step.kind === 'game' ? gameLine(lesson.game) : learnLine(lesson);
  }, [lesson, step]);
  React.useEffect(() => {
    if (lesson) noteOpened('opening', lesson.id);
  }, [lesson]);
  const finish = React.useCallback(() => recordOpeningStep(id, key), [id, key]);

  if (!lesson || !opening || !step) {
    return (
      <View className="flex-1 items-center justify-center gap-4 p-6">
        <Stack.Screen options={{ title: 'Lesson' }} />
        <Text className="text-center text-muted-foreground">This lesson isn’t in the library.</Text>
        <Button onPress={() => router.back()}>
          <Text>Back</Text>
        </Button>
      </View>
    );
  }

  const goal = step.branch?.goal ?? lesson.learned;
  const moves = [...(step.branch ? learnLine(lesson) : []), ...line].map((m) => m.uci);
  const leave = () => (router.canGoBack() ? router.back() : router.replace(`/openings/${id}`));
  // What follows this step, skipping what you've done already.
  const after = next && next.key !== key ? next : undefined;
  return (
    <View className="flex-1">
      <Stack.Screen options={{ title: opening.name }} />
      {step.kind === 'game' ? (
        <LessonGame key={key} game={lesson.game} line={line} side={lesson.side} onSeen={finish} onDone={leave} />
      ) : (
        <LessonLine
          key={key}
          title={step.branch?.name ?? opening.name}
          line={line}
          side={lesson.side}
          opening={opening.name}
          goal={goal}
          beginner={beginner}
          memory={!!memory && key === wanted}
          onLearned={finish}
          next={
            after ? { label: after.kind === 'game' ? 'The famous game' : 'Next reply', onPress: () => setKey(after.key) } : { label: 'Done', onPress: leave }
          }
          after={<PlayItOut moves={moves} side={lesson.side} from={{ title: `From your ${opening.name} lesson`, plan: goal }} />}
        />
      )}
    </View>
  );
}
