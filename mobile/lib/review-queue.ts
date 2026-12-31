import { useStore } from '@/lib/use-store';
import { getReview, isSample, listGames, startReview, type MyGame, type ReviewRun } from '@/lib/my-games';
import { noteReviewed } from '@/lib/replay';
import { nobodys } from '@lib/tree';
import { useFocusEffect } from 'expo-router';
import * as React from 'react';

// Reviews your newest games one after another, so there's something to learn from before you open a
// single one. There's one Stockfish for the whole app: it runs while the Games tab is in front, and
// picks up where it was when you come back.

/** About ten seconds a game: this many is a coffee, not an evening. */
export const BATCH = 10;

export type Queue = { ids: string[]; beginner: boolean; done: number; failed: number; now?: { game: MyGame; part: number } };

let queue: Queue | undefined;
let run: ReviewRun | undefined;
let front = false;
let going = 0; // which loop is the current one
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
function set(q: Queue | undefined) {
  queue = q;
  listeners.forEach((l) => l());
}

/** Your games without a review, newest first. */
export const waiting = (games: MyGame[]) => games.filter((g) => !g.summary && g.side && !isSample(g.id) && !nobodys(g));

export function reviewAll(games: MyGame[], beginner: boolean) {
  set({ beginner, ids: waiting(games).slice(0, BATCH).map((g) => g.id), done: 0, failed: 0 });
  void work();
}
export function stopReviewing() {
  pause();
  set(undefined);
}

function pause() {
  going++;
  run?.cancel();
  run = undefined;
}

async function work() {
  pause();
  const mine = going;
  const current = () => mine === going && !!queue;
  while (front && current()) {
    const q: Queue = queue!;
    const id = q.ids[q.done];
    if (!id) return set({ ...q, now: undefined });
    const game = listGames().find((g) => g.id === id);
    let failed = q.failed;
    // Gone, or opened and reviewed in the meantime: nothing left to do.
    if (game && !getReview(id)) {
      set({ ...q, now: { game, part: 0 } });
      run = startReview(game, (done, total) => {
        if (current()) set({ ...queue!, now: { game, part: done / total } });
      });
      try {
        noteReviewed(game, await run.promise, q.beginner);
      } catch {
        if (!current()) return; // stopped, not failed: this game is the next one again
        failed++;
      }
    }
    if (!current()) return;
    set({ ...queue!, done: q.done + 1, failed, now: undefined });
  }
}

/** The queue, kept going while this screen is in front. */
export function useReviewQueue(): Queue | undefined {
  useFocusEffect(
    React.useCallback(() => {
      front = true;
      if (queue && queue.done < queue.ids.length) void work();
      return () => {
        front = false;
        pause();
      };
    }, [])
  );
  return useStore(subscribe, () => queue);
}
