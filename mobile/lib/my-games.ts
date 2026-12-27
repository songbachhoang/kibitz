import { createNativeEngine, engineKind } from '@/engine/native-engine';
import { ACCURACY_VERSION, refreshAccuracy, refreshNotes, reviewGame } from '@lib/analysis';
import { joinIdentity, switches, type Identity, type SavedGame } from '@lib/backup';
import { fetchGames, resultFor, SITE_NAME, userSide, type Site, type Usernames } from '@lib/importers';
import { levelFromGames, settleLevel, type Level } from '@lib/levels';
import { pgnUuid, siteGameId } from '@lib/pgn';
import { joinLines, sameMainLine } from '@lib/tree';
import type { GameMeta, Review, Side } from '@lib/types';
import Storage from 'expo-sqlite/kv-store';
import * as React from 'react';
import { db, sqliteEvalCache } from './db';
import { recordActivity } from './streak';
import { REVIEW, REVIEW_DEPTH } from './review-settings';
import { SAMPLE_GAMES } from './sample-game';

// Your own games: the Chess.com / Lichess usernames you gave (kept on this phone, sent only to that
// site in the API call), the games fetched for them, and their reviews.

export const SITES: Site[] = ['chesscom', 'lichess'];
/** Opening the app refreshes at most this often per site; pull-to-refresh skips the wait. */
const REFRESH_EVERY_MS = 5 * 60_000;

// ---- Settings (key-value store) ----------------------------------------------------------------

export type Account = Usernames & {
  /** When each site was last asked for new games. */
  lastSync?: Partial<Record<Site, number>>;
  /** Due-card reminders: undefined until asked, then the player's answer. */
  reminders?: boolean;
  /** "N new games ready" from the background check. On unless turned off. */
  newGames?: boolean;
  /** The level your rating gives, as of the last sync. */
  ratedLevel?: Level;
  /** A level picked in Settings, over the rating's. null: back to the rating's after a pick. */
  levelPick?: Level | null;
  /** The answer to "how well do you know chess?", which the app used to ask. Counts only without a rating. */
  level?: Level | 'auto';
  /** Started without a Chess.com or Lichess account ("I don't have an account yet"). */
  noAccount?: boolean;
};

const ACCOUNT = 'kibitz:account';
const listeners = new Set<() => void>();
let account: Account | null = null;
let games: MyGame[] | null = null;

function changed() {
  games = null;
  notify();
}

function notify() {
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function getAccount(): Account {
  if (!account) {
    try {
      account = JSON.parse(Storage.getItemSync(ACCOUNT) ?? '{}') as Account;
    } catch {
      account = {};
    }
  }
  return account;
}

export function updateAccount(patch: Partial<Account>) {
  account = { ...getAccount(), ...patch };
  Storage.setItemSync(ACCOUNT, JSON.stringify(account));
  changed();
}

export const useAccount = () => React.useSyncExternalStore(subscribe, getAccount);
export const hasUsername = (a: Account) => !!(a.chesscom || a.lichess);

/**
 * Saves the usernames. A site whose name changed forgets its games (they were someone else's) and
 * fetches afresh; their evals stay cached, so reviewing one again is still instant.
 */
export function setUsernames(names: Usernames) {
  const a = getAccount();
  const lastSync = { ...a.lastSync };
  let ratedLevel = a.ratedLevel;
  for (const site of SITES) {
    const next = names[site]?.trim() || undefined;
    if (next?.toLowerCase() === a[site]?.toLowerCase()) continue;
    db.runSync('DELETE FROM games WHERE source = ?', site);
    delete lastSync[site];
    ratedLevel = undefined; // it came from someone else's games
  }
  updateAccount({ chesscom: names.chesscom?.trim() || undefined, lichess: names.lichess?.trim() || undefined, lastSync, ratedLevel });
}

// ---- Games (SQLite) ----------------------------------------------------------------------------

export type GameSummary = {
  accuracy: Review['accuracy'];
  mistakes: Record<Side, number>;
  blunders: Record<Side, number>;
};

export type MyGame = GameMeta & {
  /** Your side: from the username saved for the game's site, or the side you played in the app. */
  side?: Side;
  outcome?: 'win' | 'loss' | 'draw';
  summary?: GameSummary;
  reviewed: boolean;
};

type Row = { meta: string; summary: string | null; reviewed: number };

function toGame(r: Row, a: Account): MyGame {
  const meta = JSON.parse(r.meta) as GameMeta;
  const side = meta.you ?? userSide(meta, a);
  return {
    ...meta,
    side,
    outcome: side ? resultFor(meta.result, side) : undefined,
    summary: r.summary ? (JSON.parse(r.summary) as GameSummary) : undefined,
    reviewed: !!r.reviewed,
  };
}

/** Newest first. */
export function listGames(): MyGame[] {
  if (!games) {
    const a = getAccount();
    games = db.getAllSync<Row>('SELECT meta, summary, review IS NOT NULL AS reviewed FROM games ORDER BY end_time DESC').map((r) => toGame(r, a));
  }
  return games;
}

export const useMyGames = () => React.useSyncExternalStore(subscribe, listGames);

export function getGame(id: string): MyGame | undefined {
  return listGames().find((g) => g.id === id);
}

// The sample games aren't yours: they aren't saved, count toward nothing, and their reviews last until
// the app closes (their evals stay cached, so opening one again is quick).
const SAMPLES: MyGame[] = SAMPLE_GAMES.map((g) => ({ ...g, reviewed: false }));
const sampleReviews = new Map<string, Review>();
export const isSample = (id: string) => !getGame(id) && SAMPLES.some((g) => g.id === id);

/** A game opened from someone's link and not saved. */
export const isGuest = (id: string) => isSample(id) && !SAMPLE_GAMES.some((g) => g.id === id);

/**
 * Opens a game from a link. One that's in your games is that one; any other stays out of them until you
 * save it, like a sample game. Your side is known when you're one of its players. `maybeYours`: it could
 * be your own game under a name the app doesn't know, so once it's saved the review asks who you were.
 */
export function openGuest(meta: GameMeta, maybeYours = false): MyGame {
  const mine = getGame(meta.id);
  if (mine) return mine;
  const at = SAMPLES.findIndex((g) => g.id === meta.id);
  if (at >= 0 && !isGuest(meta.id)) return SAMPLES[at]; // someone shared a sample game
  const side = userSide(meta, getAccount());
  const guest: MyGame = { ...meta, ...(!maybeYours && { shared: true }), side, outcome: side && resultFor(meta.result, side), reviewed: false };
  if (at >= 0) SAMPLES[at] = guest;
  else SAMPLES.push(guest);
  return guest;
}

/** Puts a game from a link in your games, with the review it already has. */
export function saveGuest(id: string) {
  const guest = SAMPLES.find((g) => g.id === id);
  if (!guest) return;
  const { side: _side, outcome: _outcome, reviewed: _reviewed, summary: _summary, ...meta } = guest;
  const review = sampleReviews.get(id);
  addGames([meta]);
  if (review) db.runSync('UPDATE games SET review = ?, summary = ? WHERE id = ?', JSON.stringify(review), JSON.stringify(summarize(review)), id);
  changed();
}

export const findGame = (id: string) => getGame(id) ?? SAMPLES.find((g) => g.id === id);

/** One of your games, or a sample game. */
export function useGame(id: string): MyGame | undefined {
  return useMyGames().find((g) => g.id === id) ?? SAMPLES.find((g) => g.id === id);
}

/**
 * A saved review. One saved before the current versions gets its notes and accuracy rebuilt from its
 * evals (no engine needed) and saved again, quietly: this runs while a screen renders.
 */
export function getReview(id: string): Review | undefined {
  const row = db.getFirstSync<{ review: string | null; meta: string }>('SELECT review, meta FROM games WHERE id = ?', id);
  if (!row) return sampleReviews.get(id);
  if (!row.review) return undefined;
  const saved = JSON.parse(row.review) as Review;
  const review = refreshAccuracy(refreshNotes(saved, (JSON.parse(row.meta) as GameMeta).pgn));
  if (review !== saved) {
    writeReview(id, review);
    queueMicrotask(changed); // after this render: the games list shows the new summary
  }
  return review;
}

function writeReview(id: string, review: Review) {
  db.runSync('UPDATE games SET review = ?, summary = ? WHERE id = ?', JSON.stringify(review), JSON.stringify(summarize(review)), id);
}

/**
 * Counts accuracy again in every review from an older version, so the games list and the averages,
 * which only read summaries, compare like with like. Notes wait until the review is opened: rebuilding
 * them is slow.
 */
export async function refreshOldAccuracy() {
  const old = await db.getAllAsync<{ id: string }>(
    "SELECT id FROM games WHERE review IS NOT NULL AND ifnull(json_extract(review, '$.accuracyVersion'), 1) < ?",
    ACCURACY_VERSION
  );
  for (const { id } of old) {
    await new Promise((r) => setTimeout(r, 0)); // room for taps between games
    try {
      const row = db.getFirstSync<{ review: string | null }>('SELECT review FROM games WHERE id = ?', id);
      if (row?.review) writeReview(id, refreshAccuracy(JSON.parse(row.review) as Review));
    } catch {
      // A review that can't be read stays as it was.
    }
  }
  if (old.length) changed();
}

/**
 * Adds games not saved yet; returns the ones that were new. One that came as Chess.com's PGN is saved under
 * its uuid: when the import brings it, it keeps that id (its review and cards go by it) and gets the rest.
 */
export function addGames(list: GameMeta[]): GameMeta[] {
  const added: GameMeta[] = [];
  let matched = false;
  db.withTransactionSync(() => {
    const byUuid = new Map(db.getAllSync<{ id: string }>("SELECT id FROM games WHERE id GLOB 'chesscom-*-*-*-*-*-*'").map((r) => [r.id.split('-').slice(2).join('-'), r.id]));
    for (const g of list) {
      const same = byUuid.size && g.source === 'chesscom' ? byUuid.get(pgnUuid(g.pgn) ?? '') : undefined;
      if (same && same !== g.id) {
        const row = db.getFirstSync<{ meta: string }>('SELECT meta FROM games WHERE id = ?', same)!;
        const here = JSON.parse(row.meta) as GameMeta;
        if (siteGameId(here) === g.id && !here.shared) continue;
        // Its moves stay as they are: they can have side lines by now.
        db.runSync('UPDATE games SET meta = ?, end_time = ? WHERE id = ?', JSON.stringify({ ...g, id: same, pgn: here.pgn }), g.endTime, same);
        matched = true;
        continue;
      }
      const r = db.runSync(
        'INSERT OR IGNORE INTO games (id, source, end_time, meta, added) VALUES (?, ?, ?, ?, ?)',
        g.id,
        g.source,
        g.endTime,
        JSON.stringify(g),
        Date.now()
      );
      if (r.changes) added.push(g);
      // Shared with the app before the import got to it: now it's fetched like the others.
      else if (!g.shared && db.runSync("UPDATE games SET meta = json_remove(meta, '$.shared') WHERE id = ? AND json_extract(meta, '$.shared')", g.id).changes) matched = true;
    }
  });
  if (added.length || matched) changed();
  return added;
}

/**
 * Saves a game from the analysis board. One that's here already gets its side lines, and keeps its
 * review as long as its own moves are the same.
 */
export function putGame(g: GameMeta) {
  const row = db.getFirstSync<{ meta: string }>('SELECT meta FROM games WHERE id = ?', g.id);
  if (!row) return void addGames([g]);
  const old = JSON.parse(row.meta) as GameMeta;
  if (sameMainLine(old.pgn, g.pgn)) db.runSync('UPDATE games SET meta = ? WHERE id = ?', JSON.stringify({ ...old, pgn: g.pgn }), g.id);
  else db.runSync('UPDATE games SET meta = ?, end_time = ?, review = NULL, summary = NULL WHERE id = ?', JSON.stringify(g), g.endTime, g.id);
  changed();
}

/** Takes a game out again (one played in the app that you went on with after its end). */
export function removeGame(id: string) {
  db.runSync('DELETE FROM games WHERE id = ?', id);
  changed();
}

/** Every game and review as stored, for a backup. */
export const storedGames = () => db.getAllSync<{ meta: string; review: string | null }>('SELECT meta, review FROM games ORDER BY end_time DESC');

/**
 * Adds a backup's usernames, games and reviews. A site where the backup has another username than the
 * phone changes to it, and the phone's games from there go, as when you change it in Settings. A game
 * that's here already gets the side lines and the review it doesn't have.
 */
export function restoreGames(identity: Identity, list: SavedGame[]) {
  const a = getAccount();
  const next = joinIdentity(a, identity);
  const lastSync = { ...a.lastSync };
  for (const site of SITES) if (next[site]?.toLowerCase() !== a[site]?.toLowerCase()) delete lastSync[site];
  const restored = { ...a, ...next, lastSync };
  db.withTransactionSync(() => {
    for (const site of switches(a, identity)) db.runSync('DELETE FROM games WHERE source = ?', site);
    for (const { meta, review } of list) {
      const stored = review ? [JSON.stringify(review), JSON.stringify(summarize(review))] : [null, null];
      const added = db.runSync(
        'INSERT OR IGNORE INTO games (id, source, end_time, meta, review, summary, added) VALUES (?, ?, ?, ?, ?, ?, ?)',
        meta.id,
        meta.source,
        meta.endTime,
        JSON.stringify(meta),
        ...stored,
        Date.now()
      );
      if (added.changes) continue;
      const row = db.getFirstSync<{ meta: string; reviewed: number }>('SELECT meta, review IS NOT NULL AS reviewed FROM games WHERE id = ?', meta.id);
      if (!row) continue;
      const here = JSON.parse(row.meta) as GameMeta;
      const j = joinGame(here, meta);
      if (!j) continue;
      if (j.game !== here) db.runSync('UPDATE games SET meta = ?, end_time = ? WHERE id = ?', JSON.stringify(j.game), j.game.endTime, meta.id);
      // A review is of the game's own moves: the phone's stays while those are the same.
      if (row.reviewed && !j.longer) continue;
      if (j.longer || review) db.runSync('UPDATE games SET review = ?, summary = ? WHERE id = ?', ...(j.same ? stored : [null, null]), meta.id);
    }
    // Together with the games, so a restore that fails leaves both as they were.
    Storage.setItemSync(ACCOUNT, JSON.stringify(restored));
  });
  account = restored;
  changed();
}

/**
 * The phone's version of a game with what the backup's adds. `longer`: its own moves go on further now;
 * `same`: they're the backup's. Undefined when the moves can't be compared: the phone's stays.
 */
function joinGame(here: GameMeta, theirs: GameMeta): { game: GameMeta; longer: boolean; same: boolean } | undefined {
  if (here.pgn === theirs.pgn) return { game: here, longer: false, same: true };
  try {
    const pgn = joinLines(here.pgn, theirs.pgn);
    if (!pgn) return { game: here, longer: false, same: sameMainLine(here.pgn, theirs.pgn) };
    const longer = !sameMainLine(here.pgn, pgn);
    const same = sameMainLine(pgn, theirs.pgn);
    return { game: longer && same ? { ...theirs, pgn } : { ...here, pgn }, longer, same };
  } catch {
    return undefined;
  }
}

function summarize(review: Review): GameSummary {
  const count = (side: Side, cls: string) => review.moves.filter((m) => m.color === side && m.cls === cls).length;
  return {
    accuracy: review.accuracy,
    mistakes: { w: count('w', 'mistake'), b: count('b', 'mistake') },
    blunders: { w: count('w', 'blunder'), b: count('b', 'blunder') },
  };
}

export function saveReview(id: string, review: Review) {
  if (isSample(id)) {
    sampleReviews.set(id, review);
    return;
  }
  recordActivity();
  db.runSync('UPDATE games SET review = ?, summary = ? WHERE id = ?', JSON.stringify(review), JSON.stringify(summarize(review)), id);
  changed();
}

// ---- Fetching new games ------------------------------------------------------------------------

export type SyncResult = {
  /** Games new since the last check (not counting a site's first import). */
  fresh: GameMeta[];
  errors: Partial<Record<Site, string>>;
};

let running: Promise<SyncResult> | null = null;
let queued: { force: boolean; promise: Promise<SyncResult> } | null = null;
let syncState: { busy: boolean; errors: SyncResult['errors'] } = { busy: false, errors: {} };

/** Whether a fetch is running, and what went wrong in the last one (per site). */
export const useSyncState = () => React.useSyncExternalStore(subscribe, () => syncState);

function setSyncState(s: typeof syncState) {
  syncState = s;
  notify();
}

/**
 * Asks each site with a saved username for games newer than the newest one on the phone (at most
 * the newest 25: after a longer break, the older ones of that stretch aren't fetched). Sites are
 * asked one after the other, each at most every 5 minutes unless `force`; a 429 pauses that site.
 */
export function syncGames(opts: { force?: boolean } = {}): Promise<SyncResult> {
  const force = !!opts.force;
  if (!running) return startSync(force);
  // A sync is running, maybe from before a username was saved: run one more after it, so the
  // caller's request (and a forced one's skip of the 5-minute wait) isn't lost.
  if (queued) {
    queued.force ||= force;
    return queued.promise;
  }
  const next = { force, promise: Promise.resolve() as unknown as Promise<SyncResult> };
  next.promise = running
    .catch(() => undefined)
    .then(() => {
      queued = null;
      return startSync(next.force);
    });
  queued = next;
  return next.promise;
}

function startSync(force: boolean) {
  setSyncState({ ...syncState, busy: true });
  running = doSync({ force })
    .then((r) => {
      setSyncState({ busy: false, errors: r.errors });
      return r;
    })
    .catch((e) => {
      setSyncState({ ...syncState, busy: false });
      throw e;
    })
    .finally(() => (running = null));
  return running;
}

async function doSync({ force = false }): Promise<SyncResult> {
  const result: SyncResult = { fresh: [], errors: {} };
  for (const site of SITES) {
    const a = getAccount();
    const name = a[site];
    if (!name) continue;
    const last = a.lastSync?.[site];
    if (!force && last && Date.now() - last < REFRESH_EVERY_MS) continue;
    // Yours, and fetched: a friend's newer game, or one of yours you shared with the app, must not hide the
    // ones before it.
    const newest = listGames().find((g) => g.source === site && g.side && !g.shared)?.endTime;
    try {
      const got = await fetchGames(site, name, { since: newest });
      if (getAccount()[site] !== name) continue; // the username changed while this was in flight
      const added = addGames(got);
      // A site's first import isn't "new games", even when it found none (then the next ones are).
      if (last) result.fresh.push(...added);
      updateAccount({ lastSync: { ...getAccount().lastSync, [site]: Date.now() } });
    } catch (e) {
      result.errors[site] = e instanceof Error ? e.message : `${SITE_NAME[site]} couldn't be reached.`;
    }
  }
  // The level follows the rating in your latest games.
  const now = levelFromGames(listGames());
  if (now) {
    const had = getAccount().ratedLevel;
    const level = settleLevel(had, now);
    if (level !== had) updateAccount({ ratedLevel: level });
  }
  return result;
}

// ---- Reviewing ---------------------------------------------------------------------------------

const evalCache = sqliteEvalCache(engineKind);

export type ReviewRun = { promise: Promise<Review>; cancel: () => void };

/**
 * Reviews a saved game on the phone's Stockfish and saves the result. Positions already in the eval
 * cache skip the engine, so a game reviewed before (or stopped halfway) comes back fast.
 */
export function startReview(game: GameMeta, onProgress: (done: number, total: number) => void): ReviewRun {
  const engine = createNativeEngine(2);
  const promise = reviewGame(game.pgn, engine, REVIEW_DEPTH, onProgress, { ...REVIEW, cache: evalCache })
    .then((review) => {
      saveReview(game.id, review);
      return review;
    })
    .finally(() => engine.terminate());
  return { promise, cancel: () => engine.terminate() };
}
