import { describe, expect, test } from 'vitest';
import { canShowAd, localDay, MIN_GAP_MS, pastFirstDay, withFirstOpen, type AdState } from './rules';

// Local times, so the tests mean the same thing in any time zone.
const at = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m).getTime();
const HOUR = 60 * 60 * 1000;

describe('localDay', () => {
  test('is the phone-local calendar day, zero-padded', () => {
    expect(localDay(new Date(2026, 0, 5, 23, 59).getTime())).toBe('2026-01-05');
    expect(localDay(at(8, 0, 0))).toBe('2026-12-08');
  });
});

describe('first day', () => {
  const installed = withFirstOpen({}, at(8, 9));

  test('the first open records today', () => {
    expect(installed).toEqual({ firstOpenDay: '2026-12-08' });
  });

  test('a later launch keeps the first day', () => {
    expect(withFirstOpen(installed, at(20, 9))).toBe(installed);
  });

  test('no ad on the first day, even late at night', () => {
    expect(canShowAd(installed, at(8, 9, 30))).toBe(false);
    expect(canShowAd(installed, at(8, 23, 59))).toBe(false);
    expect(pastFirstDay(installed, at(8, 23, 59))).toBe(false);
  });

  test('from the next calendar day on, an ad may show', () => {
    expect(canShowAd(installed, at(9, 0, 1))).toBe(true);
    expect(pastFirstDay(installed, at(9, 0, 1))).toBe(true);
  });

  test('no first-open record means no ad', () => {
    expect(canShowAd({}, at(9, 12))).toBe(false);
    expect(canShowAd({ lastShownAt: at(1, 12) }, at(9, 12))).toBe(false);
  });

  test('a clock set before the first day means no ad', () => {
    expect(canShowAd(installed, at(7, 12))).toBe(false);
  });
});

describe('once a day', () => {
  const base: AdState = { firstOpenDay: '2026-12-01' };

  test('never shown: allowed', () => {
    expect(canShowAd(base, at(8, 10))).toBe(true);
  });

  test('a second ad the same day is refused, however late', () => {
    const s = { ...base, lastShownAt: at(8, 7) };
    expect(canShowAd(s, at(8, 7, 1))).toBe(false);
    expect(canShowAd(s, at(8, 23, 59))).toBe(false);
  });

  test('just after midnight is refused until 8 hours have passed', () => {
    const s = { ...base, lastShownAt: at(8, 23, 55) };
    expect(canShowAd(s, at(9, 0, 5))).toBe(false);
    expect(canShowAd(s, at(8, 23, 55) + MIN_GAP_MS - 1)).toBe(false);
    expect(canShowAd(s, at(8, 23, 55) + MIN_GAP_MS)).toBe(true);
  });

  test('the next day, 8 hours or more later, is allowed', () => {
    expect(canShowAd({ ...base, lastShownAt: at(8, 18) }, at(9, 9))).toBe(true);
    expect(canShowAd({ ...base, lastShownAt: at(1, 18) }, at(9, 9))).toBe(true);
  });

  test('a day with a daylight-saving change still allows one ad', () => {
    // 2026-11-01 ends DST in North America; whatever the zone, 24 hours later is another day.
    const s: AdState = { firstOpenDay: '2026-10-01', lastShownAt: new Date(2026, 10, 1, 12).getTime() };
    expect(canShowAd(s, new Date(2026, 10, 1, 12).getTime() + 24 * HOUR)).toBe(true);
  });
});

describe('clock changes and bad data', () => {
  const base: AdState = { firstOpenDay: '2026-12-01' };

  test('clock turned back below the last ad: no ad', () => {
    expect(canShowAd({ ...base, lastShownAt: at(8, 12) }, at(8, 11))).toBe(false);
    expect(canShowAd({ ...base, lastShownAt: at(8, 12) }, at(7, 20))).toBe(false);
  });

  test('a last-shown time far in the future was a broken clock: ignored', () => {
    expect(canShowAd({ ...base, lastShownAt: new Date(2099, 0, 1).getTime() }, at(8, 12))).toBe(true);
  });

  test('a non-number last-shown time is ignored', () => {
    expect(canShowAd({ ...base, lastShownAt: NaN }, at(8, 12))).toBe(true);
  });
});
