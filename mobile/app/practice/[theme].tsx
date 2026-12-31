import { noteOpened } from '@/lib/activity';
import { PlayItOut } from '@/components/play-it-out';
import { PuzzleStage } from '@/components/puzzle-stage';
import { ReadMore, ResultSheet, Stage, StageEmpty } from '@/components/stage';
import { useLevel } from '@/lib/level';
import { getPractice, recordPractice, usePractice } from '@/lib/store';
import { conceptFor } from '@lib/concepts';
import { THEMES } from '@lib/lesson';
import { AIM, howHard, SPOT, LICHESS_THEMES, solution } from '@lib/practice';
import type { Theme } from '@lib/positional';
import { puzzlesFor } from '@lib/puzzle-bank';
import { puzzleNote } from '@lib/puzzle-notes';
import type { Grade } from '@lib/srs';
import type { Side } from '@lib/types';
import { router, useLocalSearchParams } from 'expo-router';
import * as React from 'react';

// Practice puzzles on one theme, easiest first, picking up where you left off.
export default function PracticeScreen() {
  const { theme } = useLocalSearchParams<{ theme: string }>();
  const valid = Object.hasOwn(LICHESS_THEMES, theme) ? (theme as Theme) : undefined;
  const puzzles = React.useMemo(() => (valid ? puzzlesFor(valid) : []), [valid]);
  const beginner = useLevel() === 'beginner';
  const stats = usePractice()[valid ?? 'fork'];
  const [i, setI] = React.useState(() => {
    const first = puzzles.findIndex((p) => !stats?.solved.includes(p.id));
    return first === -1 ? 0 : first;
  });
  const [outcome, setOutcome] = React.useState<Grade>();
  const [seen, setSeen] = React.useState(0);
  React.useEffect(() => {
    if (valid) noteOpened('theme', valid);
  }, [valid]);

  if (!valid) return <StageEmpty>No puzzles for this theme.</StageEmpty>;

  const p = puzzles[i];
  const concept = conceptFor(valid);
  const solved = stats?.solved.length ?? 0;

  function done(o: Grade) {
    setOutcome(o);
    // A shown answer isn't a solve.
    if (o !== 'revealed') recordPractice(valid!, p.id, o === 'first-try');
  }

  function next() {
    setOutcome(undefined);
    // The next one you haven't solved yet; once all are done, simply the next one.
    const done = new Set(getPractice()[valid!]?.solved);
    const order = puzzles.map((_, k) => (i + 1 + k) % puzzles.length);
    setI(order.find((k) => !done.has(puzzles[k].id)) ?? order[0]);
    setSeen((n) => n + 1);
  }

  return (
    <Stage done={solved} total={puzzles.length} count={`${solved}/${puzzles.length}`}>
      <PuzzleStage
        key={p.id}
        still={!seen}
        puzzle={p}
        eyebrow={`${THEMES[valid].topic}${p.rating ? ` · ${beginner ? howHard(p.rating) : p.rating}` : ''}`}
        ask={AIM[valid]}
        title={`${p.fen.split(' ')[1] === 'w' ? 'White' : 'Black'} to play and win`}
        outcome={outcome}
        onDone={done}
        onSkip={next}
        sheet={
          outcome && (
            <ResultSheet
              grade={outcome}
              note={puzzleNote(p, beginner) ?? SPOT[valid]}
              next="Next puzzle"
              onNext={next}
              extra={
                <PlayItOut
                  start={solution(p).at(-1)!.after}
                  side={p.fen.split(' ')[1] as Side}
                  from={{ title: 'From a puzzle', plan: 'You found the tactic. Now win the game with it.' }}
                />
              }>
              <ReadMore title={concept.title} onPress={() => router.push(`/concepts/${concept.id}`)} />
            </ResultSheet>
          )
        }
      />
    </Stage>
  );
}
