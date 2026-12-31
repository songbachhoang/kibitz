import { COLOR } from '@/components/line-ui';
import { PuzzleStage } from '@/components/puzzle-stage';
import { ResultSheet, RunEnd, Stage, StageEmpty } from '@/components/stage';
import { markDone } from '@/lib/activity';
import { useLevel } from '@/lib/level';
import { keepLineMiss, practiceNow } from '@/lib/lines';
import { recordLineRun } from '@/lib/store';
import { sanWords } from '@lib/levels';
import { whyThis } from '@lib/line-notes';
import { pathText, practicePuzzle } from '@lib/lines';
import { moveLabel } from '@lib/opening-trainer';
import type { Grade } from '@lib/srs';
import { Chess } from 'chess.js';
import { useLocalSearchParams } from 'expo-router';
import * as React from 'react';

// Up to eight positions from your own openings, one move each: the ones you've just changed first, then
// where you waver. `path` and `side` keep it to one line, `chosen` to what comes from one new move.

export default function LinePracticeScreen() {
  const { path, side, chosen } = useLocalSearchParams<{ path?: string; side?: string; chosen?: string }>();
  const beginner = useLevel() === 'beginner';
  // Fixed when it opens, so an answer doesn't reshuffle the rest.
  const [items] = React.useState(() => {
    if (!path) return practiceNow();
    const line = path.split('_');
    const all = practiceNow({ path: line, side: side === 'b' ? 'b' : 'w' });
    return chosen ? all.filter((i) => i.path.length === line.length || i.path[line.length] === chosen).filter((i) => i.fresh) : all;
  });
  const [at, setAt] = React.useState(0);
  const [outcome, setOutcome] = React.useState<Grade>();
  const [right, setRight] = React.useState(0);
  const item = items[at];
  const puzzle = React.useMemo(() => item && practicePuzzle(item), [item]);

  if (!item || !puzzle) {
    if (!items.length) return <StageEmpty>Every position is learned for now. They come back when it’s time.</StageEmpty>;
    return (
      <RunEnd
        right={right}
        total={items.length}
        title={right === items.length ? 'You know these' : `${right} of ${items.length} right`}
        body={right === items.length ? 'They’ll come back later, to make sure they stick.' : 'The ones you missed come back tomorrow, with your other mistakes.'}
      />
    );
  }

  const mine: 'w' | 'b' = item.path.length % 2 ? 'b' : 'w';
  const them = COLOR[mine === 'w' ? 'b' : 'w'];
  const last = item.path.at(-1);
  const move = last && (beginner ? sanWords(last) : moveLabel(item.path.length - 1, last));

  function done(o: Grade) {
    setOutcome(o);
    recordLineRun(item.key, o === 'first-try');
    if (o === 'first-try') setRight((n) => n + 1);
    // Shown without a try: it belongs in the deck as much as a wrong move does.
    if (o === 'revealed') keepLineMiss(item, item.answer);
    if (at === items.length - 1) markDone('lines');
  }

  return (
    <Stage done={at + (outcome ? 1 : 0)} total={items.length} count={`${at + 1}/${items.length}`}>
      <PuzzleStage
        key={`${item.key}:${at}`}
        still={!at}
        puzzle={puzzle}
        eyebrow={!beginner && item.path.length > 1 ? pathText(item.path) : 'Your openings'}
        title={move ? `${them} plays ${move}. And you?` : 'What do you open with?'}
        ask={item.met && move ? `You met it in ${item.met.games} of ${item.met.of} games here.` : undefined}
        outcome={outcome}
        onDone={done}
        drill
        onMiss={({ uci }) => {
          const played = new Chess(puzzle.fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san;
          keepLineMiss(item, played);
          return beginner ? 'Not this one.' : `${played} isn’t your move here.`;
        }}
        sheet={
          outcome && (
            <ResultSheet
              grade={outcome}
              note={`${beginner ? sanWords(item.answer).replace(/^./, (c) => c.toUpperCase()) : moveLabel(item.path.length, item.answer)}: ${whyThis(item.path, item.answer).replace(/^It/, 'it')}`}
              next={at === items.length - 1 ? 'Finish' : 'Next'}
              onNext={() => {
                setAt((n) => n + 1);
                setOutcome(undefined);
              }}
            />
          )
        }
      />
    </Stage>
  );
}
