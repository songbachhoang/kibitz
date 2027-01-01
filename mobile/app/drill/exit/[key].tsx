import { PuzzleStage } from '@/components/puzzle-stage';
import { ResultSheet, Stage, StageEmpty } from '@/components/stage';
import { Text } from '@/components/ui/text';
import { markDone } from '@/lib/activity';
import { recordDrillMiss, type DrillMiss } from '@/lib/drill';
import { useLevel } from '@/lib/level';
import { useGames } from '@/lib/store';
import { sanWords } from '@lib/levels';
import { numbered } from '@lib/opening-plans';
import { exitPuzzle, moveLabel, numberedFrom, yourExits } from '@lib/opening-trainer';
import type { Grade } from '@lib/srs';
import { Chess } from 'chess.js';
import { router, useLocalSearchParams } from 'expo-router';
import * as React from 'react';

// One place your games left the book: find a book move there, then play on along the main line.
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export default function ExitDrillScreen() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const words = useLevel() === 'beginner';
  const games = useGames();
  // Fixed when the screen opens, so a lesson saved meanwhile doesn't reshuffle it.
  const [groups] = React.useState(() => yourExits(games).groups);
  const index = groups.findIndex((g) => g.key === key);
  const group = groups[index];
  const puzzle = React.useMemo(() => (group ? exitPuzzle(group) : undefined), [group]);
  const [outcome, setOutcome] = React.useState<Grade>();
  const [misses, setMisses] = React.useState<DrillMiss[]>([]);

  if (!group || !puzzle) return <StageEmpty>This exit isn't in your lesson games any more.</StageEmpty>;

  const { exit } = group;
  const next = groups[index + 1];
  const toDeck = misses.filter((m) => !m.book).length;
  const board = new Chess(exit.fen);
  const mainLine = numberedFrom(
    exit.ply,
    puzzle.line.map((u) => board.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san)
  );

  const go = () => (next ? router.replace(`/drill/exit/${next.key}`) : router.back());
  return (
    <Stage done={index + (outcome ? 1 : 0)} total={groups.length} count={`${index + 1}/${groups.length}`}>
      <PuzzleStage
        key={puzzle.id}
        still
        puzzle={puzzle}
        eyebrow={group.opening ?? 'Your games'}
        title="Find the book move"
        ask={`You played ${group.played.map((san) => (words ? sanWords(san) : moveLabel(exit.ply, san))).join(' or ')} here in ${plural(group.games.length, 'game')}.`}
        outcome={outcome}
        onDone={(o) => {
          setOutcome(o);
          markDone(`exit:${group.key}`);
        }}
        onSkip={go}
        drill
        onMiss={(m) => {
          const miss = recordDrillMiss(m, group.opening ?? 'Your games', words);
          setMisses((all) => [...all, miss]);
          return miss.message;
        }}
        sheet={
          outcome && (
            <ResultSheet
              grade={outcome}
              title={outcome === 'first-try' ? 'Back in the book' : 'Again tomorrow'}
              note={`Book moves here: ${exit.book.map((b) => moveLabel(exit.ply, b.san)).join(', ')}.`}
              next={next ? 'Next' : 'Finish'}
              onNext={go}>
              <Text className="text-[15px] leading-[21px] text-foreground/70">Main line: {mainLine}</Text>
              {toDeck > 0 && (
                <Text className="text-[15px] leading-[21px] text-foreground/70">
                  {toDeck === 1 ? 'The position you missed is' : 'The positions you missed are'} back tomorrow with your mistakes.
                </Text>
              )}
            </ResultSheet>
          )
        }
      />
    </Stage>
  );
}
