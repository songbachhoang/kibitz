import { useBasics, useEndgames, useOpeningProgress, useTraps, type BasicsStats, type EndgameStats, type TrapStats } from '@/lib/store';
import { EASY_SET_DONE, lessonStars, UNITS, type Unit, type UnitItem } from '@lib/basics';
import { getConcept } from '@lib/concepts';
import { EASY_SETS, easyPuzzles, type EasySet } from '@lib/easy-sets';
import { ENDGAMES } from '@lib/endgames';
import type { LessonProgress } from '@lib/opening-lesson';
import { getOpening } from '@lib/opening-plans';
import { TRAPS } from '@lib/traps';
import type { Href } from 'expo-router';
import * as React from 'react';

// Where you are on the Start here path: each item's title, screen and whether it's done.

export type ItemView = { key: string; title: string; href: Href; done: boolean; aside?: string; stars?: number };
export type UnitView = { unit: Unit; items: ItemView[]; done: number; total: number };
export type PathView = { units: UnitView[]; next?: { unit: UnitView; item: ItemView; index: number }; done: number; total: number; finished: boolean };

/** The key a concept page records when you open it from anywhere. */
export const conceptKey = (id: string) => `concept:${id}`;

const SET_SIZE = Object.fromEntries((Object.keys(EASY_SETS) as EasySet[]).map((s) => [s, easyPuzzles(s).length])) as Record<EasySet, number>;

function itemView(item: UnitItem, basics: BasicsStats, endgames: EndgameStats, traps: TrapStats, openings: LessonProgress): ItemView {
  switch (item.kind) {
    case 'lesson': {
      const was = basics.lessons[item.lesson.id];
      return {
        key: item.lesson.id,
        title: item.lesson.title,
        href: `/basics/lesson/${item.lesson.id}`,
        done: !!was,
        stars: was && lessonStars(item.lesson, was.moves),
      };
    }
    case 'easy': {
      const solved = basics.puzzles[item.set]?.solved.length ?? 0;
      return { key: `easy:${item.set}`, title: EASY_SETS[item.set].title, href: `/easy/${item.set}`, done: solved >= EASY_SET_DONE, aside: `${solved}/${SET_SIZE[item.set]}` };
    }
    case 'concept':
      return { key: conceptKey(item.id), title: `Read: ${getConcept(item.id)?.title ?? item.id}`, href: `/concepts/${item.id}`, done: !!basics.lessons[conceptKey(item.id)] };
    case 'endgame':
      return { key: `endgame:${item.id}`, title: ENDGAMES.find((e) => e.id === item.id)?.title ?? item.id, href: `/endgames/${item.id}`, done: !!endgames[item.id]?.doneAt };
    case 'trap':
      return { key: `trap:${item.id}`, title: TRAPS.find((t) => t.id === item.id)?.name ?? item.id, href: `/traps/${item.id}`, done: !!traps[item.id]?.found };
    case 'opening':
      return { key: `opening:${item.id}:build`, title: `Your first opening: ${getOpening(item.id)?.name ?? item.id}`, href: `/openings/learn/${item.id}?step=build`, done: !!openings[item.id]?.build };
  }
}

export function pathView(basics: BasicsStats, endgames: EndgameStats, traps: TrapStats, openings: LessonProgress): PathView {
  const units = UNITS.map((unit) => {
    const items = unit.items.map((i) => itemView(i, basics, endgames, traps, openings));
    return { unit, items, done: items.filter((i) => i.done).length, total: items.length };
  });
  let next: PathView['next'];
  for (const [index, u] of units.entries()) {
    const item = u.items.find((i) => !i.done);
    if (item) {
      next = { unit: u, item, index };
      break;
    }
  }
  const done = units.reduce((n, u) => n + u.done, 0);
  const total = units.reduce((n, u) => n + u.total, 0);
  return { units, next, done, total, finished: !next };
}

export function usePath(): PathView {
  const basics = useBasics();
  const endgames = useEndgames();
  const traps = useTraps();
  const openings = useOpeningProgress();
  return React.useMemo(() => pathView(basics, endgames, traps, openings), [basics, endgames, traps, openings]);
}
