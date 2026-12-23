// The day streak's arithmetic, apart from storage so it can be tested.

/** Local calendar date, "2026-12-20". */
export function dayOf(t: number) {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export type Streak = {
  /** Days in a row, ending today, or yesterday if today isn't done yet. */
  count: number;
  /** Whether today already counts. */
  today: boolean;
  /** The last seven days, oldest first: active or not. */
  week: { day: string; label: string; active: boolean }[];
};

export function streakFrom(list: string[], now = Date.now()): Streak {
  const active = new Set(list);
  const DAY = 86_400_000;
  const today = active.has(dayOf(now));
  let count = 0;
  // Count back from today (or yesterday, when today isn't done yet). Noon avoids DST edges.
  const noon = new Date(now);
  noon.setHours(12, 0, 0, 0);
  for (let t = noon.getTime() - (today ? 0 : DAY); active.has(dayOf(t)); t -= DAY) count++;
  const week = Array.from({ length: 7 }, (_, i) => {
    const t = noon.getTime() - (6 - i) * DAY;
    return { day: dayOf(t), label: new Date(t).toLocaleDateString(undefined, { weekday: 'narrow' }), active: active.has(dayOf(t)) };
  });
  return { count, today, week };
}
