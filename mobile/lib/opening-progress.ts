import { useLevel } from '@/lib/level';
import { useMyGames } from '@/lib/my-games';
import { useOpeningProgress } from '@/lib/store';
import type { Level } from '@lib/levels';
import { lessonSteps, nextOpening, openingCounts, yourOpening, type LessonProgress, type LessonStep } from '@lib/opening-lesson';
import { getOpeningLesson, LESSONS } from '@lib/opening-lessons';
import { getOpening } from '@lib/opening-plans';
import * as React from 'react';

// Where you are in the opening lessons, for the opening's page, Home and Today's 3.

export type StepView = LessonStep & { done: boolean };
export type LessonView = { steps: StepView[]; done: number; next?: StepView };

const stepsOf = new Map(LESSONS.map((l) => [l.id, lessonSteps(l, getOpening(l.id)!.name)]));

/** Just starting: the first reply, then the famous game; the other replies come after. */
export function lessonView(id: string, progress: LessonProgress, level: Level): LessonView {
  const steps = (stepsOf.get(id) ?? []).map((s) => ({ ...s, done: !!progress[id]?.[s.key] }));
  const order = level === 'beginner' ? [...steps.slice(0, 2), ...steps.slice(-1), ...steps.slice(2, -1)] : steps;
  return { steps, done: steps.filter((s) => s.done).length, next: order.find((s) => !s.done) };
}

export function useLessonView(id: string): LessonView {
  const progress = useOpeningProgress();
  const level = useLevel();
  return React.useMemo(() => lessonView(id, progress, level), [id, progress, level]);
}

/** Not the ones against a bot: those often start from the lesson's own line. */
function useYourGames() {
  const games = useMyGames();
  return React.useMemo(() => games.filter((g) => g.source !== 'matewise'), [games]);
}

/** Your games with this opening, from the side the lesson teaches. */
export function useYourOpening(id: string) {
  const games = useYourGames();
  return React.useMemo(() => {
    const lesson = getOpeningLesson(id);
    return lesson && yourOpening(lesson, games);
  }, [id, games]);
}

/** The opening lesson step to offer in Today's 3. */
export function useNextOpening() {
  const progress = useOpeningProgress();
  const level = useLevel();
  const games = useYourGames();
  const played = React.useMemo(() => openingCounts(LESSONS, games), [games]);
  return React.useMemo(() => {
    const ids = LESSONS.map((l) => l.id);
    const o = nextOpening(ids, progress, (id) => !lessonView(id, progress, level).next, played);
    const step = o && lessonView(o.id, progress, level).next;
    if (!o || !step) return undefined;
    const name = getOpening(o.id)!.name;
    return { id: o.id, step: step.key, title: step.kind === 'build' ? `Learn an opening: ${name}` : `${name}: ${step.title}`, started: o.started };
  }, [progress, level, played]);
}
