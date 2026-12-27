import { SectionTitle } from '@/components/game-ui';
import { COLOR, LinkRow, plural, Tag } from '@/components/line-ui';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { practiceNow, useLines } from '@/lib/lines';
import { ENOUGH, lineView, pathText, type Reply } from '@lib/lines';
import { moveLabel } from '@lib/opening-trainer';
import type { Side } from '@lib/types';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { ScrollView, View } from 'react-native';

// One line you play: how it went, what they really answer, and whether your moves hold up. A reply you
// meet often opens the line one step further.

const list = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
const TAGS = { fix: 'Costs you', open: 'No set answer', new: 'Your new move', solid: 'Solid' } as const;

export default function LineScreen() {
  const params = useLocalSearchParams<{ side: string; path: string }>();
  const side: Side = params.side === 'b' ? 'b' : 'w';
  const { view } = useLines();
  const path = React.useMemo(() => (params.path ?? '').split('_').filter(Boolean), [params.path]);
  const line = React.useMemo(() => view && path.length > 0 && lineView(path, side, view.games, view.spots, view.evals, view.picks, view.mistakes), [view, path, side]);
  if (!line || !line.games)
    return (
      <View className="flex-1 items-center justify-center p-6">
        <Stack.Screen options={{ title: 'Your line' }} />
        <Text className="text-center text-muted-foreground">None of your last three months of games has this line.</Text>
      </View>
    );
  const most = Math.max(...line.replies.map((r) => r.games), 1);
  const them = side === 'w' ? 'Black' : 'White';
  const solid = line.replies.filter((r) => r.state === 'solid');
  const same = solid.length > 1 && solid.every((r) => r.answer === solid[0].answer) ? solid[0].answer : undefined;
  const onward = [...path, ...(line.goOn ? [line.goOn] : [])];
  const open = (r: Reply) =>
    r.state === 'fix' || r.state === 'open'
      ? router.push(`/lines/fix/${r.key}`)
      : router.push({ pathname: '/lines/line', params: { side, path: [...onward, r.san].join('_') } });
  const items = practiceNow({ path, side });
  return (
    <>
      <Stack.Screen options={{ title: `As ${COLOR[side]}` }} />
      <ScrollView contentContainerClassName="gap-4 px-4 pb-12 pt-2" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-1">
          <Text className="text-3xl font-black tracking-tight" accessibilityRole="header">
            {pathText(path)}
          </Text>
          <Text className="leading-6 text-muted-foreground">
            {plural(line.games, 'game')}: {line.win} won, {line.draw} drawn, {line.loss} lost.{line.goOn ? ` You go on with ${moveLabel(path.length, line.goOn)}.` : ''}
          </Text>
        </View>
        {line.replies.length > 0 && (
          <>
            <SectionTitle>What {them} plays next</SectionTitle>
            <Card className="gap-0 py-0">
              {line.replies.map((r, i) => (
                <LinkRow
                  key={r.san}
                  first={!i}
                  title={moveLabel(line.ply, r.san)}
                  aside={plural(r.games, 'game')}
                  detail={r.answer ? `You play ${moveLabel(line.ply + 1, r.answer)}` : r.games >= 3 ? 'You play something different each time' : undefined}
                  onPress={() => open(r)}>
                  <View className="h-2 overflow-hidden rounded-full bg-secondary">
                    <View style={{ width: `${(100 * r.games) / most}%` }} className="h-full rounded-full bg-[#c9a66b]" />
                  </View>
                  {r.state && r.state !== 'solid' ? <Tag kind={r.state}>{TAGS[r.state]}</Tag> : null}
                </LinkRow>
              ))}
            </Card>
          </>
        )}
        {solid.length > 0 && (
          <Card className="gap-2 px-4 py-4">
            <Tag kind="solid">Solid</Tag>
            <Text className="leading-6">
              {same
                ? `You answer ${list(solid.map((r) => moveLabel(line.ply, r.san)))} with ${moveLabel(line.ply + 1, same)}. That holds up against each of them, so there’s nothing to change.`
                : `Your ${solid.length > 1 ? 'answers' : 'answer'} to ${list(solid.map((r) => moveLabel(line.ply, r.san)))} ${solid.length > 1 ? 'hold' : 'holds'} up, so there’s nothing to change.`}
            </Text>
          </Card>
        )}
        {items.length > 0 && (
          <Button onPress={() => router.push({ pathname: '/lines/practice', params: { side, path: path.join('_') } })}>
            <Text>Practise this line</Text>
          </Button>
        )}
        {line.games < ENOUGH && <Text className="text-center text-xs text-muted-foreground">With only {plural(line.games, 'game')}, the results are mostly luck.</Text>}
      </ScrollView>
    </>
  );
}
