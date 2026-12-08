// Evals cached per position and depth, so reviewing a game again (or a game sharing its opening)
// doesn't run the engine on positions it has already searched. The phone keeps them in SQLite;
// tests use the in-memory store below.
import type { PositionEval } from "./types";

/**
 * Board, side to move, castling and en passant: what the engine's answer depends on. The move
 * counters are left out, so the same position reached at another move number hits the cache.
 */
export function evalKey(fen: string) {
  return fen.split(" ").slice(0, 4).join(" ");
}

export type EvalCache = {
  /** The shallowest cached eval of this position searched at least `depth` deep. */
  get(fen: string, depth: number): PositionEval | undefined | Promise<PositionEval | undefined>;
  put(e: PositionEval): void | Promise<void>;
};

/** Reuses a cached eval, with the requested FEN (its move counters may differ from the cached one). */
export async function cachedEval(cache: EvalCache | undefined, fen: string, depth: number, compute: () => Promise<PositionEval>) {
  const hit = await cache?.get(fen, depth);
  if (hit) return { ...hit, fen };
  const e = await compute();
  await cache?.put(e);
  return e;
}

/** A cache in memory: the same lookup rules as the phone's SQLite table. */
export function memoryEvalCache(): { get(fen: string, depth: number): PositionEval | undefined; put(e: PositionEval): void; size(): number } {
  const byKey = new Map<string, PositionEval[]>();
  return {
    get(fen, depth) {
      return (byKey.get(evalKey(fen)) ?? []).filter((e) => e.depth >= depth).sort((a, b) => a.depth - b.depth)[0];
    },
    put(e) {
      const k = evalKey(e.fen);
      byKey.set(k, [...(byKey.get(k) ?? []).filter((x) => x.depth !== e.depth), e]);
    },
    size: () => [...byKey.values()].reduce((n, xs) => n + xs.length, 0),
  };
}
