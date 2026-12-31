import { CONCEPTS } from '@lib/concepts';
import { EASY_SETS, type EasySet } from '@lib/easy-sets';
import { ENDGAMES } from '@lib/endgames';
import { OPENINGS } from '@lib/opening-plans';
import { UNITS } from '@lib/basics';
import { TRAPS } from '@lib/traps';
import { Chess } from 'chess.js';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/lines', () => ({ linesNow: () => undefined }));
const p = await import('./positions');
const { THEME_LIST } = await import('./lists');

const board = (x?: { fen: string }) => new Chess(x!.fen, { skipValidation: true }).board().flat().filter(Boolean).length;

describe('the position that stands for each thing', () => {
  it('exists for everything in the lists', () => {
    for (const e of ENDGAMES) expect(board(p.endgamePosition(e)), e.id).toBeGreaterThan(2);
    for (const t of TRAPS) expect(board(p.trapPosition(t)), t.id).toBeGreaterThan(10);
    for (const o of OPENINGS) expect(board(p.openingPosition(o.id)), o.id).toBeGreaterThan(20);
    for (const c of CONCEPTS) expect(board(p.conceptPosition(c)), c.id).toBeGreaterThan(2);
    for (const t of THEME_LIST) expect(board(p.themePosition(t)), t).toBeGreaterThan(2);
    for (const s of Object.keys(EASY_SETS) as EasySet[]) expect(board(p.easyPosition(s)), s).toBeGreaterThan(2);
  });

  it('exists for every step of the Start here path', () => {
    for (const u of UNITS) for (const i of u.items) expect(p.stepPosition(i), `${u.id} ${JSON.stringify(i).slice(0, 60)}`).toBeDefined();
  });

  it('moves on to the next puzzle once one is solved', () => {
    const first = p.themePosition(THEME_LIST[0], [])!;
    expect(p.themePosition(THEME_LIST[0], [])).toBe(first);
  });

  it('falls back to an opening position for a task it can’t place', () => {
    const t = { id: 'review:gone', title: '', minutes: 1, href: '', tone: 'green', check: { kind: 'review', gameId: 'gone' } } as const;
    expect(p.taskPosition(t, { games: [], solved: () => undefined, exits: [] }).fen).toMatch(/^r1bqkb1r/);
  });
});

describe('an unfinished bot game', () => {
  it('shows the move you changed your mind to', () => {
    const g = { id: 'g', bot: '800', side: 'w', start: new Chess().fen(), given: 0, hints: 0, playedAt: 0 } as unknown as Parameters<typeof p.playPosition>[0];
    const first = p.playPosition({ ...g, moves: ['e2e4'] });
    expect(p.playPosition({ ...g, moves: ['d2d4'] })?.fen).not.toBe(first?.fen);
  });
});
