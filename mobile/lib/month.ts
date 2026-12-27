import { getAccount, getReview, hasUsername, listGames, SITES, useAccount, useMyGames, type MyGame } from '@/lib/my-games';
import { useLevel } from '@/lib/level';
import { getDays } from '@/lib/streak';
import { fetchBetween, userSide, type Usernames } from '@lib/importers';
import { buildLesson } from '@lib/lesson';
import { LESSONS } from '@lib/opening-lessons';
import {
  addMonths,
  bestGame,
  bestMoment,
  buildReport,
  costMoment,
  digest,
  keepGames,
  monthGame,
  monthOf,
  monthStart,
  openingToLearn,
  reportMonths,
  type Digest,
  type Month,
  type MonthGame,
  type MonthReport,
  type ReportMoment,
} from '@lib/report';
import { siteGameId } from '@lib/pgn';
import { nobodys } from '@lib/tree';
import Storage from 'expo-sqlite/kv-store';
import * as React from 'react';

// The monthly reports on the phone. A month is put together once it's over: every game of it from the
// sites (the phone itself only has the ones it fetched), a digest of each reviewed game, and the
// positions to show. It's kept, and only redone when you've reviewed more of its games or your level changed.

export type MonthView = {
  report: MonthReport;
  beginner: boolean;
  /** Your own position for what cost you most, and your move of the month. */
  cost?: ReportMoment;
  best?: ReportMoment;
  /** An opening lesson on the moves you play. */
  lesson?: string;
};
type Saved = {
  view: MonthView;
  /** What it was made from; made again when this changes. */
  from: string;
  /** Whose games these are, and the ones the sites gave. */
  names: string;
  games: MonthGame[];
  /** Fetched a day or more after the month ended: the sites' own lists can be hours behind. */
  settled: boolean;
  digests: Digest[];
};

/** Goes up when a report made by an older version should be made again. */
const VERSION = 1;
const KEY = 'matewise:month:';
const SEEN = 'matewise:months-seen';
/** The first days of a month, when Home shows the report on the last one. */
export const MONTH_CARD_DAYS = 7;

const cache = new Map<Month, Saved | null>();
const running = new Map<string, Promise<MonthView>>();
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const changed = () => listeners.forEach((l) => l());

function read(month: Month): Saved | null {
  if (!cache.has(month)) {
    try {
      cache.set(month, JSON.parse(Storage.getItemSync(KEY + month) ?? 'null') as Saved | null);
    } catch {
      cache.set(month, null);
    }
  }
  return cache.get(month)!;
}

const namesOf = (a: Usernames) => SITES.map((s) => a[s]?.toLowerCase() ?? '').join('|');

/** Your reviewed games of the month and the one before. Not against bots: hints and take-backs help there. */
const reviewedIn = (games: MyGame[], month: Month) =>
  games.filter((g) => g.side && g.reviewed && g.source !== 'matewise' && !nobodys(g) && g.endTime >= monthStart(month, -1) && g.endTime < monthStart(month, 1));

const settledNow = (month: Month) => Date.now() >= monthStart(month, 1) + 86_400_000;

const madeFrom = (games: MyGame[], month: Month, beginner: boolean) => {
  const own = games.filter((g) => g.side && g.source !== 'chesscom' && g.source !== 'lichess' && monthOf(g.endTime) === month).length;
  return [VERSION, namesOf(getAccount()), beginner, reviewedIn(games, month).length, own, settledNow(month)].join(' ');
};

const breathe = () => new Promise((r) => setTimeout(r, 0)); // room for taps between games

/** Makes the month's report, or hands back the one that's still right. Throws when a site can't be reached. */
export function makeMonth(month: Month, beginner: boolean): Promise<MonthView> {
  const from = madeFrom(listGames(), month, beginner);
  const saved = read(month);
  if (saved?.from === from) return Promise.resolve(saved.view);
  const id = `${month} ${from}`;
  const now = running.get(id);
  if (now) return now;
  const made = make(month, beginner, from, saved).finally(() => running.delete(id));
  running.set(id, made);
  return made;
}

async function make(month: Month, beginner: boolean, from: string, saved: Saved | null): Promise<MonthView> {
  const account = getAccount();
  const names = namesOf(account);
  const settled = settledNow(month);
  let online = saved?.names === names && (saved.settled || !settled) ? saved.games : undefined;
  if (!online) {
    const got: MonthGame[] = [];
    for (const site of SITES) {
      const name = account[site];
      if (!name) continue;
      // The month before too: the rating this one started from is its last game's.
      for (const g of await fetchBetween(site, name, monthStart(month, -1), monthStart(month, 1))) {
        const side = userSide(g, account);
        if (side) got.push(monthGame(g, side));
      }
    }
    online = keepGames(got, month);
  }

  const mine = listGames();
  const known = new Map(saved?.digests.map((d) => [d.id, d]));
  const digests: Digest[] = [];
  for (const g of reviewedIn(mine, month)) {
    const had = known.get(g.id);
    if (had && had.side === g.side) {
      digests.push(had);
      continue;
    }
    await breathe();
    const review = getReview(g.id);
    if (review) digests.push(digest(g.id, g.endTime, g.side!, review));
  }

  // A game that came as a PGN first has an id of its own; the report goes by that one.
  const own = new Map(mine.filter((g) => siteGameId(g) !== g.id).map((g) => [siteGameId(g), g.id]));
  if (own.size) online = online.map((g) => (own.has(g.id) ? { ...g, id: own.get(g.id)! } : g));
  const ids = new Set(online.map((g) => g.id));
  const games = [...online, ...mine.filter((g) => g.side && !nobodys(g) && !ids.has(g.id) && monthOf(g.endTime) === month).map((g) => monthGame(g, g.side!))];
  const report = buildReport({ month, beginner, games, digests, days: getDays() });
  const thisMonth = games.filter((g) => monthOf(g.end) === month && g.source !== 'matewise');

  const game = (gameId: string) => mine.find((g) => g.id === gameId);
  let cost: ReportMoment | undefined;
  if (report.cost.ready && report.cost.top)
    for (const gameId of report.cost.top.gameIds.slice(0, 6)) {
      await breathe();
      const g = game(gameId);
      const review = getReview(gameId);
      if (g && review) cost = costMoment(gameId, review, buildLesson(review, g.side!, g.result), g.outcome, report.cost.top, beginner);
      if (cost) break;
    }
  const top = bestGame(digests, month);
  const review = top && getReview(top.id);
  const view: MonthView = {
    report,
    beginner,
    cost,
    best: top && review && bestMoment(top.id, review, top.side, game(top.id)?.outcome, beginner),
    lesson: openingToLearn(LESSONS, thisMonth, report.openings)?.id,
  };
  // A name changed on the way: what came back is someone else's by now.
  if (namesOf(getAccount()) === names) {
    const next: Saved = { view, from, names, games: online, settled, digests };
    Storage.setItemSync(KEY + month, JSON.stringify(next));
    cache.set(month, next);
    changed();
  }
  return view;
}

export type MonthState = { view?: MonthView; error?: string; retry: () => void };

/** A month's report, made when it isn't there yet. `wanted` false: only one that's already made. */
export function useMonth(month: Month, wanted = true): MonthState {
  const level = useLevel();
  const beginner = level === 'beginner';
  const games = useMyGames();
  const account = useAccount();
  const saved = React.useSyncExternalStore(subscribe, () => read(month));
  const [error, setError] = React.useState<string>();
  const [run, setRun] = React.useState(0);
  const from = React.useMemo(() => madeFrom(games, month, beginner), [games, month, beginner, account]); // eslint-disable-line react-hooks/exhaustive-deps
  const right = saved?.from === from;
  // While it's made again after another review, the one from before stays up.
  const usable = saved?.names === namesOf(account) && saved.from.startsWith(`${VERSION} `);
  React.useEffect(() => {
    if (!wanted || right) return;
    let live = true;
    setError(undefined);
    makeMonth(month, beginner).catch((e: unknown) => {
      if (live) setError(e instanceof Error ? e.message : 'Your games couldn’t be fetched. Try again.');
    });
    return () => {
      live = false;
    };
  }, [month, beginner, wanted, right, from, run]);
  const retry = React.useCallback(() => setRun((r) => r + 1), []);
  return { view: usable ? saved!.view : undefined, error, retry };
}

/** The last month's report if it's been made from your games, for the week's focus. */
export const useLastMonth = (now: number) => {
  const month = addMonths(monthOf(now), -1);
  const account = useAccount();
  const saved = React.useSyncExternalStore(subscribe, () => read(month));
  return saved?.names === namesOf(account) ? saved.view : undefined;
};

// ---- Seen --------------------------------------------------------------------------------------------

let seen: Month[] | null = null;
function getSeen(): Month[] {
  if (!seen) {
    try {
      seen = JSON.parse(Storage.getItemSync(SEEN) ?? '[]') as Month[];
    } catch {
      seen = [];
    }
  }
  return seen;
}
export function markSeen(month: Month) {
  if (getSeen().includes(month)) return;
  seen = [...getSeen(), month];
  Storage.setItemSync(SEEN, JSON.stringify(seen));
  changed();
}
export const useSeen = () => React.useSyncExternalStore(subscribe, getSeen);

/** The last month's report for Home: in the first week of a month, until you've opened it. */
export function useMonthCard(now: number): MonthView | undefined {
  const month = addMonths(monthOf(now), -1);
  const games = useMyGames();
  const account = useAccount();
  const opened = useSeen().includes(month);
  const played = games.some((g) => g.side && monthOf(g.endTime) === month) || getDays().some((d) => d.startsWith(month));
  // With a username, only once the games since the last visit are in.
  const synced = !hasUsername(account) || !!account.lastSync;
  const wanted = new Date(now).getDate() <= MONTH_CARD_DAYS && !opened && played && synced;
  const { view } = useMonth(month, wanted);
  return wanted ? view : undefined;
}

/** Past months with a report to open, newest first. */
export function useMonths(now: number): Month[] {
  const games = useMyGames();
  const current = monthOf(now);
  return React.useMemo(() => reportMonths(games.filter((g) => g.side).map((g) => g.endTime), getDays(), monthStart(current)), [games, current]);
}
