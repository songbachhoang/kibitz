import { useStore } from '@/lib/use-store';
import { createNativeEngine, engineKind } from '@/engine/native-engine';
import { getAccount, hasUsername, listGames, SITES, useAccount, useMyGames, type MyGame } from '@/lib/my-games';
import { getDeck, getLinePicks, getLineRuns, setDeck, useLinePicks, useLineRuns } from '@/lib/store';
import { evaluatePosition } from '@lib/analysis';
import { cachedEval } from '@lib/eval-cache';
import { fetchBetween, userSide, type Usernames } from '@lib/importers';
import { whyThis } from '@lib/line-notes';
import {
  keepLineGames,
  LINE_MONTHS,
  lineGame,
  lineMistakes,
  LOOK,
  MAX_LINE_GAMES,
  openSpots,
  pathText,
  practiceItems,
  practicePuzzle,
  spotsOf,
  toCheck,
  type LineEvals,
  type LineGame,
  type LineMistake,
  type LinePicks,
  type LineRuns,
  type OpenSpot,
  type PracticeItem,
  type Spots,
  type Walked,
} from '@lib/lines';
import { moveLabel } from '@lib/opening-trainer';
import { siteGameId } from '@lib/pgn';
import { recordMiss } from '@lib/srs';
import { nobodys } from '@lib/tree';
import type { PositionEval, Side } from '@lib/types';
import { useFocusEffect } from 'expo-router';
import Storage from 'expo-sqlite/kv-store';
import * as React from 'react';
import { sqliteEvalCache } from './db';

// Your openings on the phone. The last three months of games come from the sites once a week (the phone
// itself only keeps the ones it fetched), and new ones are added as they sync. Stockfish then looks at
// the moves you repeat, while a screen that shows them is open, and what it finds is kept.

const KEY = 'matewise:lines';
/** Goes up when saved games or evals can't be used any more. */
const VERSION = 1;
const REFETCH_MS = 7 * 86_400_000;
/** Each search stops here, or at its depth: about half a minute for a year-round player, once. */
const LOOK_MS = 90;
const CONFIRM_MS = 450;
const MAX_EVALS = 600;

type Saved = {
  v: number;
  /** Whose games these are, and when the sites were last asked. */
  names: string;
  at: number;
  games: LineGame[];
  evals: LineEvals;
};
export type LinesStatus = { reading?: boolean; checking?: { done: number; total: number }; error?: string };

const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
let saved: Saved | null | undefined;
let status: LinesStatus = {};
const changed = () => listeners.forEach((l) => l());
function setStatus(s: LinesStatus) {
  status = s;
  changed();
}

const namesOf = (a: Usernames) => SITES.map((s) => a[s]?.toLowerCase() ?? '').join('|');

function read(): Saved | null {
  if (saved === undefined) {
    try {
      const s = JSON.parse(Storage.getItemSync(KEY) ?? 'null') as Saved | null;
      saved = s?.v === VERSION ? s : null;
    } catch {
      saved = null;
    }
  }
  return saved;
}
function write(next: Saved, show = true) {
  Storage.setItemSync(KEY, JSON.stringify(next));
  saved = next;
  if (show) changed();
}

// ---- Games ---------------------------------------------------------------------------------------

/** The id the site knows a game by: one that came as a PGN first has another. */
const idOf = (g: MyGame) => siteGameId(g) ?? g.id;
/** Yours, from the usual start, and not against a bot. */
const counts = (g: MyGame) => !!g.side && g.source !== 'matewise' && !g.variant && !nobodys(g);

const breathe = () => new Promise((r) => setTimeout(r, 0));

/** Runs `f` over a list in slices short enough that taps still get through. */
async function each<T>(list: T[], f: (x: T) => void) {
  let from = Date.now();
  for (const x of list) {
    f(x);
    if (Date.now() - from > 12) {
      await breathe();
      from = Date.now();
    }
  }
}

/** Three months of games from the sites, newest month first, until there are enough. */
async function fetchLines(account: Usernames, walked: Walked): Promise<LineGame[]> {
  const out: LineGame[] = [];
  const now = new Date();
  for (const site of SITES) {
    const name = account[site];
    if (!name) continue;
    let got = 0;
    // By the month in UTC, as Chess.com keeps them.
    for (let m = 0; m <= LINE_MONTHS && got < MAX_LINE_GAMES; m++) {
      const start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - m, 1);
      const end = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - m + 1, 1);
      const games = (await fetchBetween(site, name, start, end)).sort((a, b) => b.endTime - a.endTime);
      await each(games.slice(0, MAX_LINE_GAMES - got), (g) => {
        const side = userSide(g, account);
        const line = side && lineGame(g, side, walked);
        if (line) out.push(line);
      });
      got += games.length;
    }
  }
  return out;
}

let reading: Promise<void> | null = null;
/** Brings the games up to date. Asks the sites only when it's been a week, the name changed, or `force`. */
function readGames(force = false): Promise<void> {
  reading ??= doRead(force).finally(() => (reading = null));
  return reading;
}

async function doRead(force: boolean) {
  const account = getAccount();
  const names = namesOf(account);
  const had = read();
  const same = had?.names === names ? had : null;
  const walked: Walked = new Map();
  let games = same?.games ?? [];
  let at = same?.at ?? 0;
  let error: string | undefined;
  if (hasUsername(account) && (force || Date.now() - at > REFETCH_MS)) {
    if (!games.length) setStatus({ reading: true });
    try {
      games = [...games, ...(await fetchLines(account, walked))];
      at = Date.now();
    } catch (e) {
      error = e instanceof Error ? e.message : 'Your games couldn’t be fetched. Try again.';
    }
  }
  const known = new Set(games.map((g) => g.id));
  const fresh = listGames().filter((g) => counts(g) && !known.has(idOf(g)));
  await each(fresh.slice(0, MAX_LINE_GAMES), (g) => {
    const line = lineGame({ ...g, id: idOf(g) }, g.side!, walked);
    if (line) games = [...games, line];
  });
  if (namesOf(getAccount()) !== names) return setStatus({}); // someone else's by now
  const kept = keepLineGames(games, Date.now());
  const before = same?.games ?? [];
  if (!same || at !== same.at || kept.length !== before.length || kept.some((g, i) => g.id !== before[i].id)) {
    // Another player's evals are still right, but nothing here needs them.
    let evals = same?.evals ?? {};
    if (Object.keys(evals).length > MAX_EVALS) {
      const needed = new Set(kept.flatMap((g) => g.keys.split(' ')));
      evals = Object.fromEntries(Object.entries(evals).filter(([k]) => needed.has(k)));
    }
    write({ v: VERSION, names, at, games: kept, evals }, false);
  }
  setStatus({ error });
}

// ---- Stockfish -----------------------------------------------------------------------------------

const evalCache = sqliteEvalCache(engineKind); // an app closed halfway goes on from here
const slim = (e: PositionEval): PositionEval => ({ ...e, pv: e.pv.slice(0, 12) });

/** Reads the games, then has Stockfish look at what's new in them. Stops when the returned function is called. */
function work(force = false): () => void {
  let stopped = false;
  let engine: ReturnType<typeof createNativeEngine> | undefined;
  const run = async () => {
    await readGames(force);
    let found: LineEvals = {};
    const keep = () => {
      const s = read();
      if (s && Object.keys(found).length) write({ ...s, evals: { ...s.evals, ...found } }, false);
      found = {};
    };
    try {
      for (;;) {
        const s = read();
        if (stopped || !s) return;
        const list = toCheck(spotsOf(s.games), s.evals);
        if (!list.length) return;
        for (const [i, c] of list.entries()) {
          const quick = c.depth === LOOK;
          const e = await cachedEval(evalCache, c.fen, c.depth, async () => {
            // The next screen may have started its own by now, and there's one for the whole app.
            if (stopped) throw new Error('stopped');
            engine ??= createNativeEngine(2);
            return evaluatePosition(engine, c.fen, c.depth, quick ? LOOK_MS : CONFIRM_MS);
          });
          if (stopped) return;
          // The cache may have it deeper, from a review; the depth asked for is what counts here.
          found[c.key] = slim({ ...e, fen: c.fen, depth: Math.max(e.depth, c.depth) });
          if (i % 4 === 0) setStatus({ ...status, checking: { done: i, total: list.length } });
          await breathe();
        }
        keep();
      }
    } finally {
      keep();
      if (!stopped) {
        engine?.terminate();
        setStatus({ error: status.error });
      }
    }
  };
  run().catch(() => {
    if (!stopped) setStatus({ error: 'Stockfish stopped. Open this page again to go on.' });
  });
  return () => {
    stopped = true;
    engine?.terminate();
    if (status.checking) setStatus({ error: status.error });
  };
}

/**
 * Keeps your openings up to date while this screen is in front. After `wait` ms, so passing through a
 * tab doesn't start anything. `quiet` is for a screen that doesn't show them: there Stockfish starts only
 * on a phone that has reviewed a game before, as it needs some 300 MB. Returns a way to ask the sites again.
 */
export function useLinesWork(wait = 0, quiet = false) {
  const account = useAccount();
  const names = namesOf(account);
  const stop = React.useRef<() => void>(undefined);
  useFocusEffect(
    React.useCallback(() => {
      if (!names) return;
      const t = setTimeout(() => {
        if (!quiet || listGames().some((g) => g.summary)) stop.current = work();
      }, wait);
      return () => {
        clearTimeout(t);
        stop.current?.();
        stop.current = undefined;
      };
    }, [names, wait, quiet])
  );
  return React.useCallback(() => {
    stop.current?.();
    stop.current = work(true);
  }, []);
}

// ---- What the screens show -----------------------------------------------------------------------

export type LinesView = {
  games: LineGame[];
  spots: Spots;
  evals: LineEvals;
  picks: LinePicks;
  mistakes: LineMistake[];
  open: OpenSpot[];
};
let made: { from: Saved; picks: LinePicks; view: LinesView } | undefined;

function viewOf(s: Saved | null, picks: LinePicks): LinesView | undefined {
  if (!s) return undefined;
  if (made?.from !== s || made.picks !== picks) {
    const spots = made?.from.games === s.games ? made.view.spots : spotsOf(s.games);
    made = { from: s, picks, view: { games: s.games, spots, evals: s.evals, picks, mistakes: lineMistakes(s.games, spots, s.evals, picks), open: openSpots(spots, s.evals, picks) } };
  }
  return made.view;
}

/** Your openings as they're known now. Undefined before the first time, or after your username changed. */
export function useLines(): { view?: LinesView; status: LinesStatus } {
  const account = useAccount();
  const s = useStore(subscribe, read);
  const now = useStore(subscribe, () => status);
  const picks = useLinePicks();
  const view = s && s.names === namesOf(account) ? viewOf(s, picks) : undefined;
  return { view, status: now };
}

/** For a screen that can't wait for a hook. */
export const linesNow = () => {
  const s = read();
  return s && s.names === namesOf(getAccount()) ? viewOf(s, getLinePicks()) : undefined;
};

const dueNow = (v: LinesView, runs: LineRuns, within?: { path: string[]; side: Side }) => practiceItems(v.spots, v.evals, v.picks, runs, Date.now(), within);

/** What there is to practise now. */
export function useDueLines(): PracticeItem[] {
  const { view } = useLines();
  const runs = useLineRuns();
  return React.useMemo(() => (view ? dueNow(view, runs) : []), [view, runs]);
}
export const practiceNow = (within?: { path: string[]; side: Side }): PracticeItem[] => {
  const view = linesNow();
  return view ? dueNow(view, getLineRuns(), within) : [];
};

/** A position you got wrong goes into the review deck for tomorrow, with your other mistakes. */
export function keepLineMiss(i: PracticeItem, played: string) {
  const puzzle = practicePuzzle(i);
  setDeck(
    recordMiss(
      getDeck(),
      {
        id: `line:${i.key}:${puzzle.line[0]}`,
        kind: 'opening',
        puzzle,
        label: moveLabel(i.path.length, played),
        game: `Your openings · ${pathText(i.path)}`,
        note: `You go for ${moveLabel(i.path.length, i.answer)}. ${whyThis(i.path, i.answer)}`,
      },
      Date.now()
    )
  );
}

/** This game as your openings know it, for the note in its review. */
export const asLineGame = (g: MyGame) => (counts(g) ? lineGame({ ...g, id: idOf(g) }, g.side!) : undefined);

/** Whether there's anything to read your openings from. */
export function useHasLines() {
  const account = useAccount();
  const games = useMyGames();
  return hasUsername(account) || games.some(counts);
}

