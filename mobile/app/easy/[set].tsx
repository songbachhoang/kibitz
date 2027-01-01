import { noteOpened } from '@/lib/activity';
import { PlayItOut } from '@/components/play-it-out';
import { PuzzleStage } from '@/components/puzzle-stage';
import { ReadMore, ResultSheet, Stage, StageEmpty } from '@/components/stage';
import { getBasics, recordEasy, useBasics } from '@/lib/store';
import { getConcept } from '@lib/concepts';
import { EASY_SETS, easyPuzzles, isEasySet } from '@lib/easy-sets';
import { solution } from '@lib/practice';
import { puzzleNote } from '@lib/puzzle-notes';
import type { Grade } from '@lib/srs';
import type { Side } from '@lib/types';
import { router, useLocalSearchParams } from 'expo-router';
import * as React from 'react';

// A beginners' puzzle set (rated 400–900), easiest first, picking up where you left off.
export default function EasySetScreen() {
  const { set } = useLocalSearchParams<{ set: string }>();
  const valid = isEasySet(set) ? set : undefined;
  const puzzles = React.useMemo(() => (valid ? easyPuzzles(valid) : []), [valid]);
  const stats = useBasics().puzzles[valid ?? 'mate-in-1'];
  const [i, setI] = React.useState(() => {
    const first = puzzles.findIndex((p) => !stats?.solved.includes(p.id));
    return first === -1 ? 0 : first;
  });
  const [outcome, setOutcome] = React.useState<Grade>();
  const [seen, setSeen] = React.useState(0);
  React.useEffect(() => {
    if (valid) noteOpened('easy', valid);
  }, [valid]);

  if (!valid || !puzzles.length) return <StageEmpty>No puzzles here.</StageEmpty>;

  const info = EASY_SETS[valid];
  const p = puzzles[i];
  const concept = getConcept(info.concept);
  const solved = stats?.solved.length ?? 0;

  function done(o: Grade) {
    setOutcome(o);
    // A shown answer isn't a solve.
    if (o !== 'revealed') recordEasy(valid!, p.id, o === 'first-try');
  }

  function next() {
    setOutcome(undefined);
    const solvedNow = new Set(getBasics().puzzles[valid!]?.solved);
    const order = puzzles.map((_, k) => (i + 1 + k) % puzzles.length);
    setI(order.find((k) => !solvedNow.has(puzzles[k].id)) ?? order[0]);
    setSeen((n) => n + 1);
  }

  return (
    <Stage done={solved} total={puzzles.length} count={`${solved}/${puzzles.length}`}>
      <PuzzleStage
        key={p.id}
        still={!seen}
        puzzle={p}
        eyebrow={info.title}
        title={info.goal}
        outcome={outcome}
        onDone={done}
        onSkip={next}
        sheet={
          outcome && (
            <ResultSheet
              grade={outcome}
              note={puzzleNote(p, true) ?? info.tip}
              next="Next puzzle"
              onNext={next}
              extra={
                <PlayItOut
                  start={solution(p).at(-1)!.after}
                  side={p.fen.split(' ')[1] as Side}
                  from={{ title: 'From a puzzle', plan: 'You’re ahead. Trade pieces, keep yours safe, and win it.' }}
                />
              }>
              {concept && <ReadMore title={concept.title} onPress={() => router.push(`/concepts/${concept.id}`)} />}
            </ResultSheet>
          )
        }
      />
    </Stage>
  );
}
