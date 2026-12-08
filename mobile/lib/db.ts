import type { EvalCache } from '@lib/eval-cache';
import { evalKey } from '@lib/eval-cache';
import type { PositionEval } from '@lib/types';
import * as SQLite from 'expo-sqlite';

// Your games and the engine's evals, in a SQLite file on the phone. Nothing here leaves the phone.
// (Small settings and the review deck live in the key-value store, `lib/store.ts`.)
export const db = SQLite.openDatabaseSync('kibitz.db');

db.execSync(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS games (
    id TEXT PRIMARY KEY NOT NULL,
    source TEXT NOT NULL,
    end_time INTEGER NOT NULL,
    meta TEXT NOT NULL,
    review TEXT,
    summary TEXT,
    added INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS games_by_end ON games (end_time DESC);
  CREATE TABLE IF NOT EXISTS evals (
    pos TEXT NOT NULL,
    engine TEXT NOT NULL,
    depth INTEGER NOT NULL,
    eval TEXT NOT NULL,
    used INTEGER NOT NULL,
    PRIMARY KEY (pos, engine, depth)
  ) WITHOUT ROWID;
`);

/** About 200 bytes each: 100k positions is ~20 MB, a thousand games. Older ones go first. */
const MAX_EVALS = 100_000;
let putsSincePrune = 0;

/**
 * Evals per position, engine network and depth. Lookups take the shallowest eval at least as deep
 * as asked, so a game reviewed again at the same depth never reaches the engine.
 */
export function sqliteEvalCache(engine: () => string): EvalCache {
  return {
    get(fen, depth) {
      const row = db.getFirstSync<{ eval: string; depth: number }>(
        'SELECT eval, depth FROM evals WHERE pos = ? AND engine = ? AND depth >= ? ORDER BY depth LIMIT 1',
        evalKey(fen),
        engine(),
        depth
      );
      if (!row) return undefined;
      db.runSync('UPDATE evals SET used = ? WHERE pos = ? AND engine = ? AND depth = ?', Date.now(), evalKey(fen), engine(), row.depth);
      return JSON.parse(row.eval) as PositionEval;
    },
    put(e) {
      db.runSync(
        'INSERT OR REPLACE INTO evals (pos, engine, depth, eval, used) VALUES (?, ?, ?, ?, ?)',
        evalKey(e.fen),
        engine(),
        e.depth,
        JSON.stringify(e),
        Date.now()
      );
      if (++putsSincePrune >= 500) pruneEvals();
    },
  };
}

export function pruneEvals(max = MAX_EVALS) {
  putsSincePrune = 0;
  const n = db.getFirstSync<{ n: number }>('SELECT COUNT(*) AS n FROM evals')?.n ?? 0;
  if (n <= max) return;
  db.runSync('DELETE FROM evals WHERE (pos, engine, depth) IN (SELECT pos, engine, depth FROM evals ORDER BY used LIMIT ?)', n - max);
}

export function evalCount() {
  return db.getFirstSync<{ n: number }>('SELECT COUNT(*) AS n FROM evals')?.n ?? 0;
}
