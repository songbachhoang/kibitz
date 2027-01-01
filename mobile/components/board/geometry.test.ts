import { Chess } from 'chess.js';
import { expect, it } from 'vitest';
import { placement, squareAt, travel } from './geometry';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const moved = (fen: string, uci: string) => {
  const m = new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  return travel(placement(fen), placement(m.after), { from: m.from, to: m.to }).filter((t) => t.from !== t.to || t.leaves);
};

it('reads a position', () => {
  const p = placement(START);
  expect(Object.keys(p)).toHaveLength(32);
  expect([p.a8, p.e1, p.e4]).toEqual(['br', 'wk', undefined]);
  expect(squareAt(7, 7)).toBe('h1');
});

it('slides the piece that moved', () => {
  expect(moved(START, 'g1f3')).toEqual([{ code: 'wn', from: 'g1', to: 'f3' }]);
});

it('keeps a taken piece until the other lands', () => {
  expect(moved('4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1', 'e4d5')).toEqual([
    { code: 'wp', from: 'e4', to: 'd5' },
    { code: 'bp', from: 'd5', to: 'd5', leaves: true },
  ]);
});

it('takes en passant from the square beside', () => {
  expect(moved('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', 'e5d6')).toContainEqual({ code: 'bp', from: 'd5', to: 'd5', leaves: true });
});

it('slides both pieces when castling', () => {
  expect(moved('4k3/8/8/8/8/8/8/4K2R w K - 0 1', 'e1g1')).toEqual(
    expect.arrayContaining([
      { code: 'wk', from: 'e1', to: 'g1' },
      { code: 'wr', from: 'h1', to: 'f1' },
    ])
  );
});

it('turns the pawn into the queen on its way, and back', () => {
  const fen = '8/4P1k1/8/8/8/8/8/4K3 w - - 0 1';
  const after = new Chess(fen).move('e8=Q').after;
  expect(moved(fen, 'e7e8q')).toEqual([{ code: 'wq', from: 'e7', to: 'e8' }]);
  expect(travel(placement(after), placement(fen)).filter((t) => t.from !== t.to || t.leaves)).toEqual([{ code: 'wp', from: 'e8', to: 'e7' }]);
});

it('goes back over a capture without a known move', () => {
  const fen = '4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1';
  const after = new Chess(fen).move('exd5').after;
  const t = travel(placement(after), placement(fen));
  expect(t).toContainEqual({ code: 'wp', from: 'd5', to: 'e4' });
  expect(t).toContainEqual({ code: 'bp', from: 'd5', to: 'd5' });
});
