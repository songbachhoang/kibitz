import { noteOpened } from '@/lib/activity';
import { Row, Section } from '@/components/list';
import { PuzzleStage } from '@/components/puzzle-stage';
import { ReadMore, ResultSheet, Stage, StageEmpty } from '@/components/stage';
import { Segmented } from '@/components/segmented';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { recordDrillMiss, type DrillMiss } from '@/lib/drill';
import { useLevel } from '@/lib/level';
import { recordDrill, useDrills } from '@/lib/store';
import { getOpening, numbered } from '@lib/opening-plans';
import { drillPuzzle, isLearned, linesFor, shortName } from '@lib/opening-trainer';
import type { Grade } from '@lib/srs';
import type { Side } from '@lib/types';
import { router, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { View } from 'react-native';

// Drill one opening: pick a side and play its moves from memory, line by line. A wrong move is shown
// and played right away; one that leaves the book goes into the review deck.

export default function DrillScreen() {
  const params = useLocalSearchParams<{ id: string; side?: string }>();
  const opening = getOpening(params.id);
  const lines = linesFor(params.id);
  const drills = useDrills();
  const words = useLevel() === 'beginner';
  const [side, setSide] = React.useState<Side>(params.side === 'b' ? 'b' : 'w');
  const [i, setI] = React.useState(0);
  const [run, setRun] = React.useState(0); // bumps to restart the same line
  const [outcome, setOutcome] = React.useState<Grade>();
  const [misses, setMisses] = React.useState<DrillMiss[]>([]);
  React.useEffect(() => {
    if (opening) noteOpened('drill', opening.id);
  }, [opening]);

  const line = lines[i];
  const puzzle = React.useMemo(() => (line ? drillPuzzle(line, side) : undefined), [line, side]);

  if (!opening || !line || !puzzle) return <StageEmpty>No lines to drill for this opening.</StageEmpty>;

  function start(next: { side?: Side; index?: number }) {
    if (next.side) setSide(next.side);
    if (next.index !== undefined) setI(next.index);
    setRun((r) => r + 1);
    setOutcome(undefined);
    setMisses([]);
  }

  function onMiss(miss: { fen: string; lastMove?: string; uci: string; expected: string }) {
    const m = recordDrillMiss(miss, line.name, words);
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
    <Stage done={lines.filter((l) => isLearned(l, drills[`${l.id}:${side}`])).length} total={lines.length} count={`Line ${i + 1}/${lines.length}`}>
      <PuzzleStage
        key={`${puzzle.id}:${run}`}
        still={!run}
        puzzle={puzzle}
        eyebrow={`${opening.name} · as ${sideName}`}
        title={shortName(line)}
        ask={run ? undefined : 'Play it from memory.'}
        outcome={outcome}
        onDone={done}
        onSkip={() => start({ index: (i + 1) % lines.length })}
        drill
        onMiss={onMiss}
        sheet={
          outcome && (
            <ResultSheet
              grade={outcome}
              title={outcome === 'first-try' ? 'Clean run!' : misses.length ? `${misses.length} to remember` : 'That’s the line'}
              note={[
                ...misses.map((m) => `You played ${m.played}; the line goes ${m.right}.`),
                toDeck ? `${toDeck === 1 ? 'That position is' : 'Those positions are'} back tomorrow with your mistakes.` : '',
              ]
                .filter(Boolean)
                .join(' ')}
              next="Next line"
              onNext={() => start({ index: (i + 1) % lines.length })}
              extra={
                <Button variant="secondary" onPress={() => start({})}>
                  <Text>Again</Text>
                </Button>
              }>
              <Text className="text-[15px] leading-[21px] text-foreground/70">{numbered(line.moves.join(' '))}</Text>
              <ReadMore title="the plans behind it" onPress={() => router.push(`/openings/${opening.id}`)} />
            </ResultSheet>
          )
        }
        below={
          <View className="gap-5">
            <Segmented
              label="Your colour"
              options={[
                { key: 'w', label: 'White' },
                { key: 'b', label: 'Black' },
              ]}
              value={side}
              onChange={(v) => v !== side && start({ side: v })}
            />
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
          </View>
        }
      />
    </Stage>
  );
}
