import { noteOpened } from '@/lib/activity';
import { GradeBadge } from '@/components/game-ui';
import { Row, Section } from '@/components/list';
import { OUTCOME, PuzzleBoard } from '@/components/puzzle-board';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { recordDrillMiss, type DrillMiss } from '@/lib/drill';
import { recordDrill, useDrills } from '@/lib/store';
import { getOpening, numbered } from '@lib/opening-plans';
import { drillPuzzle, isLearned, linesFor, shortName } from '@lib/opening-trainer';
import type { Grade } from '@lib/srs';
import type { Side } from '@lib/types';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';

// Drill one opening: pick a side and play its moves from memory, line by line. A wrong move is shown
// and played right away; one that leaves the book goes into the review deck.

export default function DrillScreen() {
  const params = useLocalSearchParams<{ id: string; side?: string }>();
  const opening = getOpening(params.id);
  const lines = linesFor(params.id);
  const { width } = useWindowDimensions();
  const boardSize = Math.floor((width - 32) / 8) * 8;
  const drills = useDrills();
  const [side, setSide] = React.useState<Side>(params.side === 'b' ? 'b' : 'w');
  const [i, setI] = React.useState(0);
  const [run, setRun] = React.useState(0); // bumps to restart the same line
  const [outcome, setOutcome] = React.useState<Grade>();
  const [misses, setMisses] = React.useState<DrillMiss[]>([]);
  const scroll = React.useRef<ScrollView>(null);
  React.useEffect(() => {
    if (opening) noteOpened('drill', opening.id);
  }, [opening]);

  const line = lines[i];
  const puzzle = React.useMemo(() => (line ? drillPuzzle(line, side) : undefined), [line, side]);

  if (!opening || !line || !puzzle) {
    return (
      <View className="flex-1 items-center justify-center p-6">
        <Stack.Screen options={{ title: 'Drill' }} />
        <Text className="text-muted-foreground">No lines to drill for this opening.</Text>
      </View>
    );
  }

  function start(next: { side?: Side; index?: number }) {
    if (next.side) setSide(next.side);
    if (next.index !== undefined) setI(next.index);
    setRun((r) => r + 1);
    setOutcome(undefined);
    setMisses([]);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }

  function onMiss(miss: { fen: string; lastMove?: string; uci: string; expected: string }) {
    const m = recordDrillMiss(miss, line.name);
    setMisses((all) => [...all, m]);
    return m.message;
  }

  function done(o: Grade) {
    setOutcome(o);
    recordDrill(`${line.id}:${side}`, o === 'first-try', line.moves.length);
  }

  const toDeck = misses.filter((m) => !m.book).length;
  const sideName = side === 'w' ? 'White' : 'Black';

  return (
    <>
      <Stack.Screen options={{ title: opening.name }} />
      <ScrollView ref={scroll} contentContainerClassName="gap-4 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <View className="flex-row gap-2">
          {(['w', 'b'] as const).map((s) => (
            <Button key={s} size="sm" variant={side === s ? 'secondary' : 'ghost'} className="flex-1" onPress={() => s !== side && start({ side: s })}>
              <Text>Play {s === 'w' ? 'White' : 'Black'}</Text>
            </Button>
          ))}
        </View>
        <View className="gap-1">
          <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">
            Line {i + 1} of {lines.length} · {line.eco}
          </Text>
          <Text className="text-2xl font-black tracking-tight">{shortName(line)}</Text>
          <Text className="text-sm text-muted-foreground">
            Play {sideName}'s moves from memory. A wrong move is shown, and you play the right one to go on.
          </Text>
        </View>

        <PuzzleBoard key={`${puzzle.id}:${run}`} puzzle={puzzle} size={boardSize} outcome={outcome} onDone={done} drill onMiss={onMiss} />

        {outcome && (
          <Card className="gap-2 py-4">
            <CardHeader className="px-4">
              <View className="flex-row items-center justify-between">
                <CardTitle>{outcome === 'first-try' ? 'Clean run' : misses.length ? `${misses.length} to remember` : 'Shown'}</CardTitle>
                <GradeBadge grade={outcome}>{outcome === 'first-try' ? 'No wrong moves' : OUTCOME[outcome]}</GradeBadge>
              </View>
            </CardHeader>
            <CardContent className="gap-2 px-4">
              {misses.map((m, k) => (
                <Text key={k} className="text-sm">
                  You played {m.played}; the line goes {m.right}.
                </Text>
              ))}
              {toDeck > 0 && (
                <Text className="text-sm text-muted-foreground">
                  {toDeck === 1 ? 'That position is' : 'Those positions are'} in your review deck for tomorrow.
                </Text>
              )}
              <Text className="text-sm text-muted-foreground">{numbered(line.moves.join(' '))}</Text>
            </CardContent>
          </Card>
        )}

        <View className="flex-row gap-2">
          <Button variant="outline" className="flex-1" onPress={() => start({})}>
            <Text>Again</Text>
          </Button>
          <Button variant={outcome ? 'default' : 'outline'} className="flex-1" onPress={() => start({ index: (i + 1) % lines.length })}>
            <Text>{outcome ? 'Next line' : 'Skip'}</Text>
          </Button>
        </View>

        <Section title={`Lines · playing ${sideName}`}>
          {lines.map((l, k) => {
            const d = drills[`${l.id}:${side}`];
            return (
              <Row
                key={l.id}
                first={k === 0}
                title={`${k === i ? '▸ ' : ''}${shortName(l)}`}
                aside={d ? (isLearned(l, d) ? 'learned' : `${d.runs} ${d.runs === 1 ? 'run' : 'runs'}`) : undefined}
                body={numbered(l.moves.slice(0, 8).join(' ')) + (l.moves.length > 8 ? ' …' : '')}
                onPress={() => start({ index: k })}
              />
            );
          })}
        </Section>
        <Button variant="link" onPress={() => router.push(`/openings/${opening.id}`)}>
          <Text>The lesson and plans for this opening</Text>
        </Button>
        <Text className="text-center text-xs text-muted-foreground">Lines from the Lichess opening list (CC0).</Text>
      </ScrollView>
    </>
  );
}
