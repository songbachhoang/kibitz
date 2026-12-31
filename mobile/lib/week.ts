import { useStore } from '@/lib/use-store';
import { usePath } from '@/lib/basics-progress';
import { useLevel } from '@/lib/level';
import { BASIC_MATES, EASY_LIST, THEME_LIST, THEME_SIZE } from '@/lib/lists';
import { hasUsername, useAccount, useMyGames } from '@/lib/my-games';
import { MONTH_CARD_DAYS, useLastMonth, type MonthView } from '@/lib/month';
import { useNextOpening } from '@/lib/opening-progress';
import { useBasics, useDeck, useEndgames, useGames, useOpeningProgress, usePractice } from '@/lib/store';
import { useDays } from '@/lib/streak';
import { easyPuzzles } from '@lib/easy-sets';
import { ENDGAMES } from '@lib/endgames';
import { ENDGAME_LEVEL, forLevel } from '@lib/levels';
import { findPattern } from '@lib/pattern';
import { dayAfter } from '@lib/srs';
import { nobodys } from '@lib/tree';
import { daysKey, daysLeft, isWeek, planWeek, refocus, viewWeek, weekStart, type Counts, type Focus, type GoalKind, type Week, type WeekInput, type WeekView } from '@lib/week';
import Storage from 'expo-sqlite/kv-store';
import type { Href } from 'expo-router';
import * as React from 'react';

// The week's plan on the phone: counts what the stores know, plans a new week on Monday (or the first
// time you open the app after it), and keeps it. Progress comes from the same stores, so a goal moves
// whatever screen you train on.

const KEY = 'matewise:week';
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
let week: Week | null | undefined;

function load(): Week | null {
  if (week === undefined) {
    try {
      const saved: unknown = JSON.parse(Storage.getItemSync(KEY) ?? 'null');
      week = isWeek(saved) ? saved : null;
    } catch {
      week = null;
    }
  }
  return week;
}
export const getWeek = () => load() ?? undefined;
export function setWeek(w: Week | undefined) {
  week = w ?? null;
  if (w) Storage.setItemSync(KEY, JSON.stringify(w));
  else Storage.removeItemSync(KEY);
  listeners.forEach((l) => l());
}

export type WeekPlan = WeekView & { focus: Focus; daysLeft: number; /** Where each goal is worked on. */ links: Partial<Record<GoalKind, Href>> };

/** What the month's report says to work on, when it names something. */
export function monthFocus(view: MonthView | undefined, beginner: boolean): Focus | undefined {
  const top = view && view.beginner === beginner && view.report.cost.ready ? view.report.cost.top : undefined;
  if (!top) return undefined;
  return top.topic ? { topic: top.topic, why: 'month' } : { theme: top.theme, why: 'month' };
}

export function useWeek(): WeekPlan {
  const saved = useStore(subscribe, load);
  const level = useLevel();
  const account = useAccount();
  const games = useMyGames();
  const lessons = useGames();
  const deck = useDeck();
  const practice = usePractice();
  const basics = useBasics();
  const endgames = useEndgames();
  const openings = useOpeningProgress();
  const nextOpening = useNextOpening();
  const path = usePath();
  const days = useDays();
  const now = Date.now(); // eslint-disable-line react-hooks/purity
  const start = weekStart(now);
  const left = daysLeft(now);
  const month = useLastMonth(now);
  const early = new Date(now).getDate() <= MONTH_CARD_DAYS;

  const plan = React.useMemo(() => {
    const beginner = level === 'beginner';
    const mine = games.filter((g) => !nobodys(g));
    const unreviewed = mine.filter((g) => !g.summary);
    const solved = (t: (typeof THEME_LIST)[number]) => practice[t]?.solved.length ?? 0;
    const easyDone = (s: (typeof EASY_LIST)[number]) => basics.puzzles[s]?.solved.length ?? 0;
    const won = (e: { id: string }) => !!endgames[e.id]?.doneAt;
    const basic = (e: { id: string }) => BASIC_MATES.includes(e.id);
    const daysFrom = (day: string) => days.filter((d) => d >= day).length;

    const counts: Counts = {
      easy: EASY_LIST.reduce((n, s) => n + easyDone(s), 0),
      steps: path.done,
      reviews: mine.length - unreviewed.length,
      // Replays after the first: a new moment going in isn't an old mistake.
      mistakes: deck.reduce((n, c) => n + Math.max(0, c.reps - 1), 0),
      opening: Object.values(openings).reduce((n, steps) => n + Object.keys(steps).length, 0),
      endgame: ENDGAMES.filter((e) => !basic(e) && won(e)).length,
      mate: ENDGAMES.filter((e) => basic(e) && won(e)).length,
      [daysKey(start)]: daysFrom(start),
    };
    for (const t of THEME_LIST) counts[`theme:${t}`] = solved(t);
    if (saved && saved.start < start) counts[daysKey(saved.start)] = daysFrom(saved.start) - daysFrom(start);

    const pattern = findPattern(lessons);
    const fromMonth = monthFocus(month, beginner);
    const fromGames: Focus | undefined = !beginner && pattern.ready && pattern.theme ? { theme: pattern.theme, why: 'games' } : undefined;
    // The first week of a month follows the report; after that your latest games know better.
    const found = early || beginner ? (fromMonth ?? fromGames) : (fromGames ?? fromMonth);
    const focus: Focus = found ?? (beginner ? { topic: 'left-hanging' } : { theme: 'missed-tactic' });

    const easySet = EASY_LIST.find((s) => easyDone(s) < easyPuzzles(s).length);
    const nextEndgame = forLevel(ENDGAMES, (e) => ENDGAME_LEVEL[e.id], level).find((e) => !basic(e) && !won(e));
    const nextMate = ENDGAMES.find((e) => basic(e) && !won(e));
    const sunday = dayAfter(now, left);
    const input: WeekInput = {
      start,
      level,
      focus,
      counts,
      left: {
        theme: focus.theme ? THEME_SIZE - solved(focus.theme) : 0,
        easy: EASY_LIST.reduce((n, s) => n + easyPuzzles(s).length - easyDone(s), 0),
        steps: path.total - path.done,
        reviews: hasUsername(account) ? Infinity : unreviewed.length, // with a username, new games come in
        mistakes: deck.filter((c) => c.due < sunday).length,
        opening: nextOpening ? Infinity : 0,
        endgame: ENDGAMES.filter((e) => !basic(e) && !won(e)).length,
        mate: ENDGAMES.filter((e) => basic(e) && !won(e)).length,
        days: left,
      },
      last: saved && saved.start < start ? saved : undefined,
      days: left,
    };
    const kept = saved && saved.start === start && saved.level === level ? saved : undefined;
    let current = kept ?? planWeek(input);
    // Something better to go by turned up: your first games came in, or the month's report was made.
    if (kept && found && (!kept.focus.why || (early && found.why === 'month'))) current = refocus(kept, found, counts, found.theme ? THEME_SIZE - solved(found.theme) : 0);

    const theme = current.focus.theme;
    const links: WeekPlan['links'] = {
      theme: theme && `/practice/${theme}`,
      easy: easySet && `/easy/${easySet}`,
      steps: path.next?.item.href,
      reviews: unreviewed[0] ? { pathname: '/game/[id]', params: { id: unreviewed[0].id } } : '/games',
      mistakes: '/review',
      opening: nextOpening && `/openings/learn/${nextOpening.id}?step=${encodeURIComponent(nextOpening.step)}`,
      endgame: nextEndgame && `/endgames/${nextEndgame.id}`,
      mate: nextMate && `/endgames/${nextMate.id}`,
      days: '/train',
    };
    return { current, view: viewWeek(current, counts), links };
  }, [saved, level, account, games, lessons, deck, practice, basics, endgames, openings, nextOpening, path, days, start, left, month, early]); // eslint-disable-line react-hooks/exhaustive-deps

  const { current, view, links } = plan;
  React.useEffect(() => {
    if (current !== saved) setWeek(current);
  }, [current, saved]);
  return React.useMemo(() => ({ ...view, focus: current.focus, daysLeft: left, links }), [view, current, left, links]);
}
