import { TaskView } from '@/components/basics-task';
import { LessonEnd, ResultSheet, Stage, StageEmpty, useStageBoard } from '@/components/stage';
import { recordLesson } from '@/lib/store';
import { getLesson, lessonBest, lessonStars, nextLesson, unitOf, UNITS } from '@lib/basics';
import { router, useLocalSearchParams } from 'expo-router';
import * as React from 'react';

// A Start here lesson: the idea in a sentence or two, then its tasks on the board, one at a time.
export default function BasicsLessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lesson = getLesson(id);
  const [step, setStep] = React.useState(0);
  const [again, setAgain] = React.useState(false);
  const [done, setDone] = React.useState<Record<number, boolean>>({});
  // The fewest moves for each task that counts them, this time through.
  const [counted, setCounted] = React.useState<Record<number, number>>({});

  const task = lesson?.tasks[step];
  // Quiz answers are a column of buttons: they need more room than a row.
  const boardSize = useStageBoard(task?.kind === 'quiz' ? 64 + task.options.length * 66 : undefined);
  if (!lesson) return <StageEmpty>This lesson isn't on the path.</StageEmpty>;

  const unit = unitOf(lesson.id)!;
  const unitNo = UNITS.indexOf(unit) + 1;
  const lessons = unit.items.flatMap((i) => (i.kind === 'lesson' ? [i.lesson] : []));
  const index = lessons.findIndex((l) => l.id === lesson.id);
  const total = lesson.tasks.length;
  const finished = step >= total;
  const next = nextLesson(lesson.id);
  const nextInUnit = next && unitOf(next.id) === unit;

  const sum = (c: Record<number, number>) => Object.values(c).reduce((a, b) => a + b, 0) || undefined;
  const best = lessonBest(lesson);
  const moves = sum(counted);
  const stars = lessonStars(lesson, moves);

  function taskDone(n?: number) {
    const now = n === undefined ? counted : { ...counted, [step]: Math.min(n, counted[step] ?? Infinity) };
    setCounted(now);
    setDone((d) => ({ ...d, [step]: true }));
    if (step === total - 1) recordLesson(lesson!.id, sum(now));
  }

  function go(to: number) {
    if (to === 0) {
      setAgain(true);
      setDone({});
      setCounted({});
    }
    setStep(to);
  }

  if (finished || !task)
    return (
      <LessonEnd
        title={`${lesson.title}: done`}
        stars={stars || undefined}
        body={[
          stars === 3 ? `${moves} moves in all: the shortest way.` : stars ? `${moves} moves in all. The shortest way is ${best}: do it again for three stars.` : '',
          nextInUnit ? `Next: ${next!.title}.` : `That’s the end of unit ${unitNo}.`,
        ]
          .filter(Boolean)
          .join(' ')}
        next={nextInUnit ? 'Next lesson' : UNITS[unitNo] ? `On to unit ${unitNo + 1}` : 'Back to Start here'}
        onNext={() => router.replace(nextInUnit ? `/basics/lesson/${next!.id}` : UNITS[unitNo] ? `/basics/${UNITS[unitNo].id}` : '/basics')}
        onAgain={() => go(0)}
      />
    );
  return (
    <Stage follows={again} done={step + (done[step] ? 1 : 0)} total={total} count={`${step + 1}/${total}`}>
      <TaskView
        key={`${lesson.id}:${step}`}
        task={task}
        size={boardSize}
        eyebrow={`${lesson.title} · lesson ${index + 1} of ${lessons.length}`}
        idea={step ? undefined : lesson.idea}
        onDone={taskDone}
        sheet={(note) => <ResultSheet grade="solved" title="Yes, that’s it" note={note} next={step === total - 1 ? 'Finish' : 'Next'} onNext={() => go(step + 1)} />}
      />
    </Stage>
  );
}
