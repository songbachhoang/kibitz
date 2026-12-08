// When the one ad a day may show. Pure functions of the saved dates and the clock, so the rules are
// unit-tested without a phone (rules.test.ts). Plan and reasons: docs/ads-plan.md.

/** What the phone remembers about ads (key `kibitz:ads`). */
export type AdState = {
  /** Local calendar day (YYYY-MM-DD) the app was first opened with ads in it. No ad on that day. */
  firstOpenDay?: string;
  /** When the last ad was shown on screen (ms since epoch). */
  lastShownAt?: number;
};

/** At least this long between two ads, so 23:55 and 00:05 can't both have one. */
export const MIN_GAP_MS = 8 * 60 * 60 * 1000;

/** A saved time this far ahead of the clock is a clock that was wrong when it was saved: ignore it. */
const BROKEN_CLOCK_MS = 24 * 60 * 60 * 1000;

/** The phone's local calendar day, e.g. "2026-12-08". */
export function localDay(t: number): string {
  const d = new Date(t);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Past the first day of use. Until the first open is recorded, the answer is no. */
export function pastFirstDay(state: AdState, now: number): boolean {
  return !!state.firstOpenDay && localDay(now) > state.firstOpenDay;
}

/**
 * May an ad show now? Not on the first day, at most one per local calendar day, and at least
 * MIN_GAP_MS after the last one. A clock turned back since the last ad means no ad until it catches
 * up, unless the saved time is so far ahead that it was the saved time that was wrong.
 */
export function canShowAd(state: AdState, now: number): boolean {
  if (!pastFirstDay(state, now)) return false;
  const last = state.lastShownAt;
  if (last === undefined || !Number.isFinite(last) || last - now > BROKEN_CLOCK_MS) return true;
  if (last > now) return false;
  return localDay(last) !== localDay(now) && now - last >= MIN_GAP_MS;
}

/** The state after the first launch: keeps an existing first-open day. */
export function withFirstOpen(state: AdState, now: number): AdState {
  return state.firstOpenDay ? state : { ...state, firstOpenDay: localDay(now) };
}
