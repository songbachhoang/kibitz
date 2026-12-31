import type { MyGame } from '@/lib/my-games';
import { linesNow } from '@/lib/lines';
import type { Position } from '@/components/list';
import { getLesson, UNITS, type UnitItem } from '@lib/basics';
import { boardOf, type PlayGame } from '@lib/play';
import { getConcept, type Concept } from '@lib/concepts';
import { easyPuzzles, isEasySet, type EasySet } from '@lib/easy-sets';
import { getEndgame, userSide, type Endgame } from '@lib/endgames';
import { learnLine } from '@lib/opening-lesson';
import { getOpeningLesson } from '@lib/opening-lessons';
import { getOpening } from '@lib/opening-plans';
import type { Spot } from '@lib/lines';
import { parseGame } from '@lib/pgn';
import type { Theme } from '@lib/positional';
import { exampleFor, puzzlesFor } from '@lib/puzzle-bank';
import type { Puzzle } from '@lib/practice';
import type { TodayTask } from '@lib/today';
import { getTrap, trapLine, type Trap } from '@lib/traps';
import { Chess } from 'chess.js';

// The position that stands for each thing in the app, for its picture in lists and cards.

const kept = new Map<string, Position | undefined>();
/** Works out a position once. */
function once(key: string, make: () => Position | undefined): Position | undefined {
  if (!kept.has(key)) {
    let p: Position | undefined;
    try {
      p = make();
    } catch {
      p = undefined; // a game that can't be read has no picture
    }
    kept.set(key, p);
  }
  return kept.get(key);
}

const after = (sans: string[]) => {
  const c = new Chess();
  for (const san of sans) c.move(san);
  return c.fen();
};
const squaresOf = (uci?: string) => (uci ? [uci.slice(0, 2), uci.slice(2, 4)] : undefined);
const fromPuzzle = (p?: Puzzle): Position | undefined => p && { fen: p.fen, flipped: p.fen.split(' ')[1] === 'b', squares: squaresOf(p.lastMove) };

/** The next puzzle to solve in a set, or its first once all are. */
const nextIn = (puzzles: Puzzle[], solved: string[] = []) => fromPuzzle(puzzles.find((p) => !solved.includes(p.id)) ?? puzzles[0]);

export const endgamePosition = (e?: Endgame): Position | undefined => e && { fen: e.start, flipped: userSide(e) === 'b' };

export const trapPosition = (t?: Trap): Position | undefined =>
  t &&
  once(`trap:${t.id}`, () => {
    const l = trapLine(t);
    return { fen: l.fens.at(-1)!, flipped: l.trapper === 'b', squares: squaresOf(l.ucis.at(-1)) };
  });

export const openingPosition = (id: string): Position | undefined =>
  once(`opening:${id}`, () => {
    const lesson = getOpeningLesson(id);
    if (lesson) {
      const last = learnLine(lesson).at(-1)!;
      return { fen: last.after, flipped: lesson.side === 'b', squares: squaresOf(last.uci) };
    }
    const plan = getOpening(id);
    if (!plan) return undefined;
    return { fen: after(plan.moves.split(' ')) };
  });

/** An idea's own example, else a puzzle on its theme. */
export const conceptPosition = (c?: Concept): Position | undefined =>
  c &&
  once(`concept:${c.id}`, () => {
    const ex = c.example;
    if (!ex) return nextIn(puzzlesFor(c.theme));
    return 'fen' in ex ? { fen: ex.fen, squares: ex.squares } : fromPuzzle(exampleFor(ex.puzzleTag));
  });

export const themePosition = (t: Theme, solved?: string[]) => once(`theme:${t}:${solved?.length ?? 0}`, () => nextIn(puzzlesFor(t), solved));
export const easyPosition = (s: EasySet, solved?: string[]) => once(`easy:${s}:${solved?.length ?? 0}`, () => nextIn(easyPuzzles(s), solved));

/** A position your games keep reaching. */
export const spotPosition = (s: Pick<Spot, 'key' | 'path' | 'side'>) => once(`spot:${s.key}:${s.side}`, () => ({ fen: after(s.path), flipped: s.side === 'b' }));

/** How a game ended, from your side. */
export const gamePosition = (g: Pick<MyGame, 'id' | 'pgn' | 'side'>): Position | undefined =>
  once(`game:${g.id}:${g.side ?? ''}:${g.pgn.length}`, () => {
    const { fens, moves } = parseGame(g.pgn);
    return { fen: fens.at(-1)!, flipped: g.side === 'b', squares: squaresOf(moves.at(-1)?.lan) };
  });

export const playPosition = (g: PlayGame): Position | undefined => once(`play:${g.id}:${g.moves.join('')}`, () => ({ fen: boardOf(g).fen(), flipped: g.side === 'b', squares: squaresOf(g.moves.at(-1)) }));

/** A step on the Start here path. */
export function stepPosition(item?: UnitItem): Position | undefined {
  switch (item?.kind) {
    case 'lesson': {
      const task = getLesson(item.lesson.id)?.tasks[0];
      return task && { fen: task.fen };
    }
    case 'easy':
      return easyPosition(item.set);
    case 'concept':
      return conceptPosition(getConcept(item.id));
    case 'endgame':
      return endgamePosition(getEndgame(item.id));
    case 'trap':
      return trapPosition(getTrap(item.id));
    case 'opening':
      return openingPosition(item.id);
  }
}

const stepKey = (i: UnitItem) => (i.kind === 'lesson' ? i.lesson.id : i.kind === 'easy' ? `easy:${i.set}` : i.kind === 'opening' ? `opening:${i.id}:build` : `${i.kind}:${i.id}`);
export const stepByKey = (key: string) => UNITS.flatMap((u) => u.items).find((i) => stepKey(i) === key);

const START: Position = { fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4' };

export type TaskSource = {
  games: Pick<MyGame, 'id' | 'pgn' | 'side'>[];
  /** The first position due in the deck. */
  due?: Puzzle;
  solved: (key: string) => string[] | undefined;
  exits: { key: string; exit: { fen: string } }[];
};

/** What the board shows for one of Today's tasks: where it starts, or the game it's about. */
export function taskPosition(t: TodayTask, from: TaskSource): Position {
  const [kind, ...rest] = t.id.split(':');
  const id = rest.join(':');
  const found = (): Position | undefined => {
    switch (kind) {
      case 'due':
        return fromPuzzle(from.due);
      case 'review':
      case 'lesson': {
        const g = from.games.find((x) => x.id === id);
        return g && gamePosition(g);
      }
      case 'theme':
        return themePosition(id as Theme, from.solved(t.id));
      case 'easy':
        return isEasySet(id) ? easyPosition(id, from.solved(t.id)) : undefined;
      case 'step':
        return stepPosition(stepByKey(id));
      case 'endgame':
        return endgamePosition(getEndgame(id));
      case 'opening':
        return openingPosition(rest[0]);
      case 'linefix': {
        const m = linesNow()?.mistakes.find((x) => x.spot.key === id);
        return m && spotPosition(m.spot);
      }
      case 'exit': {
        const x = from.exits.find((e) => e.key === id);
        return x && { fen: x.exit.fen, flipped: x.exit.fen.split(' ')[1] === 'b' };
      }
    }
  };
  return found() ?? START;
}
