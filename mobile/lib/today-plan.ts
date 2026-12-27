import { useDoneToday } from '@/lib/activity';
import { usePath } from '@/lib/basics-progress';
import { useLevel } from '@/lib/level';
import { useDueLines, useLines } from '@/lib/lines';
import { BASIC_MATES, EASY_LIST, THEME_LIST, THEME_SIZE } from '@/lib/lists';
import { useMyGames, type MyGame } from '@/lib/my-games';
import { useNextOpening } from '@/lib/opening-progress';
import { useBasics, useChecks, useDeck, useEndgames, useGames, useOpeningProgress, usePractice } from '@/lib/store';
import { checkDue } from '@lib/blunder-check';
import { EASY_SETS, easyPuzzles } from '@lib/easy-sets';
import { ENDGAMES } from '@lib/endgames';
import { ENDGAME_LEVEL, forLevel, sanWords } from '@lib/levels';
import { THEMES } from '@lib/lesson';
import { moveLabel, yourExits } from '@lib/opening-trainer';
import { findPattern, isReplayed } from '@lib/pattern';
import { deckStatus } from '@lib/srs';
import { behind } from '@lib/week';
import { hasProgress, isDone, planToday, type TodayInput, type TodayTask } from '@lib/today';
import Storage from 'expo-sqlite/kv-store';
import { nobodys } from '@lib/tree';
import * as React from 'react';
import { dayOf } from './streak-math';
import { useWeek } from './week';

// Today's 3 on the phone: gathers what the stores know, plans the day, and keeps the plan once you
// start it. Until a task is done the plan follows the latest state (games that just synced, cards
// that just fell due); once one is under way it stays put, so a half-done task keeps its progress.

const KEY = 'matewise:today';
/** Easy puzzles solved before a beginner is offered a blunder check. */
const EASY_FIRST = 10;
type Saved = { day: string; level: string; tasks: TodayTask[] };

const opponent = (g: MyGame) => (g.side === 'w' ? g.black : g.side === 'b' ? g.white : `${g.white} and ${g.black}`);

export type TodayView = { tasks: (TodayTask & { done: boolean })[]; done: number; next?: TodayTask };

export function useToday(): TodayView {
  const level = useLevel();
  const games = useMyGames();
  const mine = React.useMemo(() => games.filter((g) => !nobodys(g)), [games]); // not the boards you only analysed
  const lessons = useGames();
  const deck = useDeck();
  const practice = usePractice();
  const basics = useBasics();
  const endgames = useEndgames();
  const checks = useChecks();
  const path = usePath();
  const doneToday = useDoneToday();
  const openings = useOpeningProgress();
  const nextOpening = useNextOpening();
  const week = useWeek();
  const top = useLines().view?.mistakes[0];
  const dueLines = useDueLines().length;
  const day = dayOf(Date.now());

  return React.useMemo(() => {
    const now = Date.now();
    const replayed = new Set(lessons.filter(isReplayed).map((l) => l.gameId));
    const counts: Record<string, number> = {};
    for (const t of THEME_LIST) counts[`theme:${t}`] = practice[t]?.solved.length ?? 0;
    for (const s of EASY_LIST) counts[`easy:${s}`] = basics.puzzles[s]?.solved.length ?? 0;
    const flags = new Set<string>(doneToday);
    for (const u of path.units) for (const i of u.items) if (i.done) flags.add(i.key);
    for (const [id, e] of Object.entries(endgames)) if (e.doneAt) flags.add(`endgame:${id}`);
    for (const [id, steps] of Object.entries(openings)) for (const step of Object.keys(steps)) flags.add(`opening:${id}:${step}`);
    for (const id of replayed) flags.add(`lesson:${id}`);
    const due = deckStatus(deck, now).due.length;
    const state = { due, reviewed: new Set(mine.filter((g) => g.summary).map((g) => g.id)), counts, flags };

    const pattern = findPattern(lessons);
    // The week's focus is the weak spot to work on today too, when it came from your games.
    const weak = level !== 'beginner' && week.focus.why && week.focus.theme ? week.focus.theme : pattern.ready ? pattern.theme : undefined;
    const open = (t: (typeof THEME_LIST)[number]) => (practice[t]?.solved.length ?? 0) < THEME_SIZE;
    const nextTheme = week.focus.theme && open(week.focus.theme) ? week.focus.theme : THEME_LIST.find(open);
    const easySet = EASY_LIST.find((s) => (basics.puzzles[s]?.solved.length ?? 0) < easyPuzzles(s).length);
    // The basic mates for a beginner; for everyone else the rest, their own level's first.
    const basic = level === 'beginner';
    const nextEndgame = forLevel(ENDGAMES, (e) => ENDGAME_LEVEL[e.id], level).find((e) => BASIC_MATES.includes(e.id) === basic && !endgames[e.id]?.doneAt);
    const input: TodayInput = {
      level,
      due,
      unreviewed: mine.filter((g) => !g.summary).map((g) => ({ id: g.id, opponent: opponent(g) })),
      toReplay: mine.filter((g) => g.summary && !replayed.has(g.id)).map((g) => ({ id: g.id, opponent: opponent(g) })),
      pattern: weak ? { theme: weak, topic: THEMES[weak].topic, left: THEME_SIZE - (practice[weak]?.solved.length ?? 0) } : undefined,
      nextTheme: nextTheme && { theme: nextTheme, topic: THEMES[nextTheme].topic, left: THEME_SIZE - (practice[nextTheme]?.solved.length ?? 0) },
      counts,
      nextStep: path.next && { key: path.next.item.key, title: path.next.item.title, href: String(path.next.item.href) },
      nextEasy: easySet && { set: easySet, title: EASY_SETS[easySet].title, left: easyPuzzles(easySet).length - (basics.puzzles[easySet]?.solved.length ?? 0) },
      nextEndgame: nextEndgame && { id: nextEndgame.id, title: nextEndgame.title },
      exits: yourExits(lessons).groups.map((g) => ({ key: g.key, label: `${g.opening ?? 'your games'}, move ${Math.floor(g.exit.ply / 2) + 1}` })),
      fix: top && { key: top.spot.key, title: `Fix your opening: ${basic ? sanWords(top.move.san) : moveLabel(top.spot.ply, top.move.san)}` },
      lines: dueLines,
      nextOpening,
      // Someone who's still learning how the pieces move has other things to do first.
      check: (!basic || EASY_LIST.reduce((n, s) => n + counts[`easy:${s}`], 0) >= EASY_FIRST) && checkDue(checks, now, (at) => dayOf(at) === day),
      behind: behind(week, now),
    };

    let saved: Saved | undefined;
    try {
      saved = JSON.parse(Storage.getItemSync(KEY) ?? 'null') ?? undefined;
    } catch {
      saved = undefined;
    }
    const started = saved && saved.day === day && saved.level === level && saved.tasks.some((t) => hasProgress(t, state));
    const tasks = started ? saved!.tasks : planToday(input);
    if (!started) Storage.setItemSync(KEY, JSON.stringify({ day, level, tasks } satisfies Saved));
    const view = tasks.map((t) => ({ ...t, done: isDone(t, state) }));
    return { tasks: view, done: view.filter((t) => t.done).length, next: view.find((t) => !t.done) };
  }, [level, mine, lessons, deck, practice, basics, endgames, path, doneToday, day, openings, nextOpening, week, top, dueLines, checks]);
}
