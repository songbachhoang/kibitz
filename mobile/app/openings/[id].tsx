import { Footer, SectionTitle } from '@/components/game-ui';
import { Row, Section } from '@/components/list';
import { PlanList } from '@/components/plan-list';
import { StaticBoard } from '@/components/static-board';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useLevel } from '@/lib/level';
import { useLessonView, useYourOpening, type StepView } from '@/lib/opening-progress';
import { trapPosition } from '@/lib/positions';
import { cn } from '@/lib/utils';
import { learnLine, replyShares, type Score, type YourOpening } from '@lib/opening-lesson';
import { sanWords } from '@lib/levels';
import { getOpeningLesson, type OpeningLesson } from '@lib/opening-lessons';
import { getOpening, numbered } from '@lib/opening-plans';
import { linesFor, moveLabel } from '@lib/opening-trainer';
import { getStructure } from '@lib/structures';
import { TRAPS } from '@lib/traps';
import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Check, ChevronRight } from 'lucide-react-native';
import * as React from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';

// An opening's page: its lesson step by step (build it, each reply, a famous game), how your own games
// with it went, then the plans, structures and traps to look up.

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const learn = (id: string, step: string, memory?: boolean) =>
  router.push({ pathname: '/openings/learn/[id]', params: { id, step, ...(memory && { memory: '1' }) } });

export default function OpeningScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const o = getOpening(id);
  const lesson = getOpeningLesson(id);
  const { steps, done, next } = useLessonView(id);
  const yours = useYourOpening(id);
  const beginner = useLevel() === 'beginner';
  const { width } = useWindowDimensions();
  const boardSize = Math.floor(Math.min(width - 32, 272) / 8) * 8;
  const fen = React.useMemo(() => lesson && learnLine(lesson).at(-1)!.after, [lesson]);
  const shares = React.useMemo(() => lesson && replyShares(lesson), [lesson]);

  if (!o || !lesson || !fen) {
    return (
      <View className="flex-1 items-center justify-center p-6">
        <Stack.Screen options={{ title: 'Opening' }} />
        <Text className="text-muted-foreground">This opening isn't in the library.</Text>
      </View>
    );
  }

  const row = (s: StepView, first: boolean) => (
    <StepRow
      beginner={beginner}
      key={s.key}
      step={s}
      first={first}
      current={s.key === next?.key}
      aside={s.branch && shares ? shareOf(lesson, s, shares) : undefined}
      onPress={() => learn(id, s.key)}
    />
  );
  const branches = steps.filter((s) => s.kind === 'branch');
  const traps = TRAPS.filter((t) => t.openingId === o.id);

  return (
    <>
      <Stack.Screen options={{ title: 'Opening' }} />
      <ScrollView contentContainerClassName="gap-4 p-4 pb-8" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-1">
          <Text className="text-3xl font-black tracking-tight">{o.name}</Text>
          <Text className="font-semibold text-muted-foreground">
            You play {lesson.side === 'w' ? 'White' : 'Black'} · {numbered(lesson.learn.map(([san]) => san).join(' '))}
          </Text>
        </View>
        <View style={{ width: boardSize, height: boardSize }} className="self-center overflow-hidden rounded-[6px]">
          <StaticBoard fen={fen} size={boardSize} flipped={lesson.side === 'b'} />
        </View>
        <Text className="leading-6">{o.idea}</Text>

        <SectionTitle>
          The lesson · {done} of {steps.length}
        </SectionTitle>
        <Card className="gap-0 overflow-hidden py-0">
          {row(steps[0], true)}
          <View className="border-t border-border bg-secondary/40 px-4 py-2">
            <Text className="text-sm font-bold text-muted-foreground">Then what does {lesson.side === 'w' ? 'Black' : 'White'} play?</Text>
          </View>
          {(beginner ? branches.slice(0, 1) : branches).map((s) => row(s, false))}
          <View className="border-t border-border px-4 py-3">
            <Text className="text-sm leading-5 text-muted-foreground">
              <Text className="text-sm font-bold">Anything else: </Text>
              {lesson.otherwise}
            </Text>
          </View>
          {row(steps.at(-1)!, false)}
        </Card>
        {beginner && branches.length > 1 && (
          <>
            <SectionTitle>More replies, when you're ready</SectionTitle>
            <Card className="gap-0 overflow-hidden py-0">{branches.slice(1).map((s, i) => row(s, i === 0))}</Card>
          </>
        )}
        {shares && <Text className="-mt-1 px-1 text-xs text-muted-foreground">Percentages: how often Lichess's top players choose each reply.</Text>}

        {yours && yours.games.length > 0 && <YourGames id={id} yours={yours} />}

        <SectionTitle>Plans to remember</SectionTitle>
        <Card className="gap-4 px-4 py-4">
          <PlanList title="For White" items={o.white} />
          <PlanList title="For Black" items={o.black} />
        </Card>
        {linesFor(o.id).length > 0 && (
          <Button variant="outline" onPress={() => router.push({ pathname: '/drill/[id]', params: { id: o.id, side: lesson.side } })}>
            <Text>Drill longer lines from memory</Text>
          </Button>
        )}
        {!!o.structures?.length && (
          <Section title="Structures it often leads to">
            {o.structures.map((id, i) => {
              const s = getStructure(id);
              return (
                s && <Row key={id} first={i === 0} position={s.example} title={s.name} body={s.summary} onPress={() => router.push(`/structures/${id}`)} />
              );
            })}
          </Section>
        )}
        {traps.length > 0 && (
          <Section title="Traps in this opening">
            {traps.map((t, i) => (
              <Row key={t.id} first={i === 0} position={trapPosition(t)} title={t.name} onPress={() => router.push(`/traps/${t.id}`)} />
            ))}
          </Section>
        )}
      </ScrollView>
      <Footer>
        <Button className="flex-1" onPress={() => (next ? learn(id, next.key) : learn(id, 'build', true))}>
          <Text numberOfLines={1}>
            {!next ? 'Build it again from memory' : done === 0 ? 'Start the lesson' : next.kind === 'game' ? 'Go on: the famous game' : `Go on: ${next.title}`}
          </Text>
        </Button>
      </Footer>
    </>
  );
}

/** How often this reply is played. A second lesson on the same reply has no share of its own. */
function shareOf(lesson: OpeningLesson, s: StepView, shares: Record<string, number>) {
  const san = s.branch!.moves[0][0];
  if (lesson.branches.find((b) => b.moves[0][0] === san) !== s.branch) return undefined;
  const n = shares[san];
  return n ? `${n}%` : undefined;
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function StepRow({
  step,
  beginner,
  first,
  current,
  aside,
  onPress,
}: {
  step: StepView;
  beginner: boolean;
  first: boolean;
  current: boolean;
  aside?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => undefined);
        onPress();
      }}
      accessibilityRole="button"
      accessibilityState={{ checked: step.done }}
      accessibilityLabel={`${step.title}. ${step.detail}${aside ? ` ${aside} of games.` : ''}${step.done ? ' Done.' : ''}`}
      className={cn('flex-row items-center gap-3 px-4 py-3 active:bg-secondary', !first && 'border-t border-border')}>
      <View className={cn('size-8 items-center justify-center rounded-full', step.done ? 'bg-primary' : current ? 'border-2 border-primary' : 'bg-secondary')}>
        {step.done ? (
          <Icon as={Check} size={18} strokeWidth={3} className="text-primary-foreground" />
        ) : current ? (
          <View className="size-3 rounded-full bg-primary" />
        ) : null}
      </View>
      <View className="flex-1">
        <Text className="font-extrabold">{beginner && step.branch ? step.branch.name : step.title}</Text>
        <Text className="text-sm text-muted-foreground">
          {beginner && step.branch ? `${capital(sanWords(step.branch.moves[0][0]))}. ` : ''}
          {step.detail}
        </Text>
      </View>
      {aside && (
        <View className="items-end">
          <Text className="font-extrabold tabular-nums">{aside}</Text>
          <Text className="text-[12px] text-muted-foreground">of games</Text>
        </View>
      )}
      <Icon as={ChevronRight} size={20} className="text-muted-foreground" />
    </Pressable>
  );
}

const score = (s: Score) => [s.win && `${s.win} won`, s.draw && `${s.draw} drawn`, s.loss && `${s.loss} lost`].filter(Boolean).join(', ');

/** Your games with the opening, by the reply you met, and where you left the lesson's line. */
function YourGames({ id, yours }: { id: string; yours: YourOpening }) {
  const lesson = getOpeningLesson(id)!;
  return (
    <>
      <SectionTitle>Your games with it</SectionTitle>
      <Card className="gap-0 overflow-hidden py-0">
        <View className="px-4 py-3">
          <Text className="text-lg font-black">{plural(yours.games.length, 'game')}</Text>
          <Text className="text-sm text-muted-foreground">{score(yours)}</Text>
        </View>
        {yours.branches.map((b) => (
          <View key={b.branch?.id ?? 'other'} className="gap-2 border-t border-border px-4 py-3">
            <View className="flex-row justify-between gap-3">
              <Text className="flex-1 font-bold">
                {b.branch ? `${moveLabel(lesson.learn.length, b.branch.moves[0][0])}: ${b.branch.name}` : 'Another reply'}
              </Text>
              <Text className="text-sm font-bold tabular-nums text-muted-foreground">{plural(b.games.length, 'game')}</Text>
            </View>
            <Text className="text-sm leading-5 text-muted-foreground">
              {score(b)}.
              {b.left
                ? ` You left the lesson with ${b.left.label} in ${b.left.games === b.games.length ? (b.games.length === 1 ? 'it' : 'all of them') : `${b.left.games} of them`}.`
                : ''}
            </Text>
            <View className="flex-row gap-2">
              {b.branch && (
                <Button size="sm" variant="secondary" className="flex-1" onPress={() => learn(id, `branch:${b.branch!.id}`)}>
                  <Text>{b.left ? `See move ${Math.floor(b.left.ply / 2) + 1}` : 'Practise it'}</Text>
                </Button>
              )}
              <Button size="sm" variant="outline" className="flex-1" onPress={() => router.push(`/game/${b.games[0]}`)}>
                <Text>{b.games.length > 1 ? 'Latest game' : 'Open the game'}</Text>
              </Button>
            </View>
          </View>
        ))}
      </Card>
    </>
  );
}
