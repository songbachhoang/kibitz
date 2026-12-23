import { expect, test } from 'vitest';
import { dayOf, streakFrom } from './streak-math';

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();

test('counts days in a row ending today', () => {
  const now = at(2026, 12, 20, 9);
  const s = streakFrom(['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'], now);
  expect(s).toMatchObject({ count: 4, today: true });
});

test('keeps yesterday’s streak alive until today is over', () => {
  const s = streakFrom(['2026-12-18', '2026-12-19'], at(2026, 12, 20, 23));
  expect(s).toMatchObject({ count: 2, today: false });
});

test('a missed day breaks it', () => {
  expect(streakFrom(['2026-12-17', '2026-12-18'], at(2026, 12, 20)).count).toBe(0);
});

test('crosses months and years', () => {
  expect(streakFrom(['2026-12-31', '2027-01-01'], at(2027, 1, 1)).count).toBe(2);
});

test('the week runs oldest first and ends today', () => {
  const s = streakFrom(['2026-12-20', '2026-12-14'], at(2026, 12, 20));
  expect(s.week).toHaveLength(7);
  expect(s.week[6]).toMatchObject({ day: '2026-12-20', active: true });
  expect(s.week[0]).toMatchObject({ day: '2026-12-14', active: true });
  expect(s.week.filter((d) => d.active)).toHaveLength(2);
});

test('dayOf uses the local calendar date', () => {
  expect(dayOf(at(2026, 3, 5, 0))).toBe('2026-03-05');
  expect(dayOf(at(2026, 3, 5, 23))).toBe('2026-03-05');
});
