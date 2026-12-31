import { COLOR } from '@/components/line-ui';
import { PuzzleStage } from '@/components/puzzle-stage';
import { ResultSheet, RunEnd, Stage, StageEmpty } from '@/components/stage';
import { useLevel } from '@/lib/level';
import { keepLineMiss, practiceNow } from '@/lib/lines';
import { EASY_LIST, THEME_LIST } from '@/lib/lists';
import { getBasics, getDeck, getGames, getPractice, recordEasy, recordLineRun, recordPractice, setDeck } from '@/lib/store';
import { EASY_SETS, easyPuzzles, type EasySet } from '@lib/easy-sets';
import { sanWords, type Level } from '@lib/levels';
import { whyThis } from '@lib/line-notes';
import { moveLabel } from '@lib/opening-trainer';
import { findPattern } from '@lib/pattern';
import type { Theme } from '@lib/positional';
import { SPOT } from '@lib/practice';
import { puzzleNote } from '@lib/puzzle-notes';
import { puzzlesFor } from '@lib/puzzle-bank';
import { cardAsk, deckStatus, schedule, type Grade } from '@lib/srs';
import type { Side } from '@lib/types';
import { buildWorkout, onceMore, type PuzzlePool, type WorkoutStep } from '@lib/workout';
import { Chess } from 'chess.js';
import * as React from 'react';

// The mixed workout: ten positions from your mistakes, your openings and the puzzles, in one go. Each
// counts where it came from, so the deck, the themes and the openings move along as if you'd gone there.

function newWorkout(level: Level): WorkoutStep[] {
  const solved = level === 'beginner' ? getBasics().puzzles : undefined;
  const practice = getPractice();
  const pattern = findPattern(getGames());
  const weak = pattern.ready ? pattern.theme : null;
  const themes = weak ? [weak, ...THEME_LIST.filter((t) => t !== weak)] : THEME_LIST;
  const pools: PuzzlePool[] = solved
    ? EASY_LIST.map((key) => ({ kind: 'easy', key, puzzles: easyPuzzles(key).filter((p) => !solved[key]?.solved.includes(p.id)) }))
    : themes.map((key) => ({ kind: 'theme', key, puzzles: puzzlesFor(key).filter((p) => !practice[key]?.solved.includes(p.id)) }));
  return buildWorkout({ cards: deckStatus(getDeck(), Date.now()).due, lines: practiceNow(), pools: pools.filter((p) => p.puzzles.length) });
}

export default function WorkoutScreen() {
  const level = useLevel();
  const beginner = level === 'beginner';
  const [steps, setSteps] = React.useState(() => newWorkout(level));
  const [at, setAt] = React.useState(0);
  const [outcome, setOutcome] = React.useState<Grade>();
  const [right, setRight] = React.useState(0);
  const [missed, setMissed] = React.useState({ all: 0, mine: 0 }); // `mine`: from your games and openings
  const step = steps[at];

  function next() {
    setOutcome(undefined);
    setAt((n) => n + 1);
  }

  if (!step) {
    const first = steps.filter((s) => !s.again).length;
    const skipped = first - right - missed.all;
    if (!first) return <StageEmpty>You’ve solved every puzzle here. Your mistakes come back when it’s time.</StageEmpty>;
    return (
      <RunEnd
        right={right}
        total={first}
        title={right === first ? 'All of them!' : `${right} of ${first} first try`}
        body={
          right === first
            ? 'A clean sheet. That doesn’t happen often.'
            : [
                missed.mine
                  ? `${missed.mine === 1 ? 'The one' : `The ${missed.mine}`} you missed from your own games ${missed.mine === 1 ? 'comes' : 'come'} back in the next few days.`
                  : '',
                skipped ? `${skipped} skipped, still waiting for you.` : '',
              ]
                .filter(Boolean)
                .join(' ') || 'You’ve now seen the answer to each one you missed.'
        }
        again="Ten more"
        onAgain={() => {
          setSteps(newWorkout(level));
          setAt(0);
          setRight(0);
          setMissed({ all: 0, mine: 0 });
        }}
      />
    );
  }

  function done(grade: Grade) {
    setOutcome(grade);
    if (step.again) return; // the first try is the one that counts
    const { from, puzzle } = step;
    if (grade === 'first-try') setRight((n) => n + 1);
    else {
      setMissed((m) => ({ all: m.all + 1, mine: m.mine + (from.kind === 'card' || from.kind === 'line' ? 1 : 0) }));
      const more = onceMore(step);
      if (more) setSteps((s) => [...s, more]);
    }
    if (from.kind === 'card') setDeck(getDeck().map((c) => (c.id === from.id ? schedule(c, grade, Date.now()) : c)));
    else if (from.kind === 'line') {
      recordLineRun(from.item.key, grade === 'first-try');
      if (grade === 'revealed') keepLineMiss(from.item, from.item.answer);
    } else if (grade !== 'revealed') {
      if (from.kind === 'easy') recordEasy(from.key as EasySet, puzzle.id, grade === 'first-try');
      else recordPractice(from.key as Theme, puzzle.id, grade === 'first-try');
    }
  }

  const line = step.from.kind === 'line' ? step.from.item : undefined;
  const { label, text } = heading(step, beginner);
  return (
    <Stage done={at + (outcome ? 1 : 0)} total={steps.length} count={`${at + 1}/${steps.length}`}>
      <PuzzleStage
        key={`${step.id}:${at}`}
        still={!at}
        puzzle={step.puzzle}
        eyebrow={`${label}${step.again ? ' · once more' : ''}`}
        title={text}
        outcome={outcome}
        onDone={done}
        onSkip={next}
        drill={!!line}
        onMiss={
          line &&
          (({ uci }) => {
            const played = new Chess(step.puzzle.fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san;
            if (!step.again) keepLineMiss(line, played);
            return beginner ? 'Not this one.' : `${played} isn’t your move here.`;
          })
        }
        sheet={outcome && <ResultSheet grade={outcome} note={after(step, beginner)} next={at === steps.length - 1 ? 'Finish' : 'Next'} onNext={next} />}
      />
    </Stage>
  );
}

/** Where it's from. Which idea to look for isn't said: in a game nobody tells you either. */
function heading(step: WorkoutStep, beginner: boolean): { label: string; text: string } {
  const side: Side = step.puzzle.fen.split(' ')[1] === 'w' ? 'w' : 'b';
  const { from } = step;
  const card = from.kind === 'card' ? getDeck().find((c) => c.id === from.id) : undefined;
  const ask = card && cardAsk(card, beginner);
  const last = from.kind === 'line' ? from.item.path.at(-1) : undefined;
  return {
    label: from.kind === 'line' ? 'Your openings' : card ? 'From your game' : step.puzzle.rating ? `Puzzle · rated ${step.puzzle.rating}` : 'Puzzle',
    text:
      from.kind === 'line'
        ? last
          ? `${COLOR[side === 'w' ? 'b' : 'w']} plays ${beginner ? sanWords(last) : moveLabel(from.item.path.length - 1, last)}. And you?`
          : 'What do you open with?'
        : ask
          ? `${ask.title}${ask.title.endsWith('?') ? '' : '.'} ${ask.task}`
          : from.kind === 'easy'
            ? EASY_SETS[from.key as EasySet].goal
            : 'Find the best move',
  };
}

function after({ from, puzzle }: WorkoutStep, beginner: boolean): string {
  if (from.kind === 'line') {
    const { path, answer } = from.item;
    return `${beginner ? sanWords(answer).replace(/^./, (c) => c.toUpperCase()) : moveLabel(path.length, answer)}: ${whyThis(path, answer).replace(/^It/, 'it')}`;
  }
  if (from.kind === 'card') return getDeck().find((c) => c.id === from.id)?.note ?? 'That’s the move to remember.';
  const why = puzzleNote(puzzle, beginner);
  if (why) return why;
  if (from.kind === 'easy') return EASY_SETS[from.key as EasySet].tip;
  return SPOT[from.key as Theme];
}
