import type { BoardBadge } from '@/components/board/badge';
import { CastleButtons } from '@/components/castle-buttons';
import Chessboard, { type ChessboardRef, type MoveResult } from '@/components/chess-board';
import { Controls, Say, type Said } from '@/components/stage';
import { useLevel } from '@/lib/level';
import { play } from '@/lib/sound';
import { sanWords } from '@lib/levels';
import { judge, solution, type Puzzle } from '@lib/practice';
import type { Grade } from '@lib/srs';
import { NAME } from '@lib/tactics';
import { Chess } from 'chess.js';
import * as Haptics from 'expo-haptics';
import { Eye, Lightbulb } from 'lucide-react-native';
import * as React from 'react';
import { View } from 'react-native';

// Solving a puzzle on a board (a review's moments have their own, in app/game/[id]/moments.tsx). Plays the
// opponent's replies, gives a hint after two misses, shows the answer. In a drill, a wrong move is
// corrected at once: the board shows the move and you play it.
// Key it by puzzle id: it keeps its own progress through the line.

export const OUTCOME: Record<Grade, string> = { 'first-try': 'Found first try', solved: 'Found', revealed: 'Shown' };

type Square = Parameters<ChessboardRef['highlight']>[0]['square'];
const sq = (uci?: string) => (uci ? { from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square } : null);
const HINT = 'rgba(255, 200, 61, 0.55)';

export type Solving = {
  puzzle: Puzzle;
  size: number;
  /** Set once solved or shown: the board shows the final position. */
  outcome?: Grade;
  onDone: (o: Grade) => void;
  /** Drill mode: after a wrong move, show the right one and have it played before going on. */
  drill?: boolean;
  /**
   * Every wrong move, with the position it was played in and the move expected there. May return what
   * to say about the move.
   */
  onMiss?: (miss: { fen: string; lastMove?: string; uci: string; expected: string }) => string | undefined;
};

/** The board of a puzzle, what to say under it, and what you can ask of it. */
export function usePuzzle({ puzzle, size, outcome, onDone, drill, onMiss }: Solving) {
  const words = useLevel() === 'beginner';
  const board = React.useRef<ChessboardRef>(null);
  const steps = React.useMemo(() => solution(puzzle), [puzzle]);
  const solver = puzzle.fen.split(' ')[1] as 'w' | 'b';
  const [at, setAt] = React.useState(0); // index in the line of the move to find
  const [misses, setMisses] = React.useState(0);
  const [hint, setHint] = React.useState(false);
  const [shown, setShown] = React.useState(false); // drill: the right move is on the board to be played
  const [say, setSay] = React.useState<Said>();
  const [badge, setBadge] = React.useState<BoardBadge>();
  const [busy, setBusyState] = React.useState(false); // a wrong move or a reply is on its way
  const busyRef = React.useRef(false); // read in onMove, which can fire before a re-render
  const setBusy = (b: boolean) => {
    busyRef.current = b;
    setBusyState(b);
  };
  // Skipped while the answer still plays: the next puzzle mustn't be marked as shown.
  const alive = React.useRef(true);
  React.useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const solving = !outcome;
  const fenAt = steps[at]?.before ?? puzzle.fen;
  const lastAt = at === 0 ? puzzle.lastMove : steps[at - 1]?.uci;
  const expected = steps[at]?.uci;

  // First show: the puzzle, or the final position when coming back to a finished one.
  React.useEffect(() => {
    if (outcome) {
      const last = steps.at(-1)!;
      board.current?.resetBoard(last.after, { lastMove: sq(last.uci), still: true });
    } else board.current?.resetBoard(puzzle.fen, { lastMove: sq(puzzle.lastMove), still: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    if (!solving || busy || !expected || !(hint || shown)) return;
    board.current?.highlight({ square: expected.slice(0, 2) as Square, color: HINT });
    if (shown) board.current?.highlight({ square: expected.slice(2, 4) as Square, color: HINT });
  }, [hint, shown, solving, busy, expected]);

  function onMove({ move }: MoveResult) {
    if (move.color !== solver || !solving || busyRef.current) return; // our own replies come through here too
    const uci = move.from + move.to + (move.promotion ?? '');
    const v = judge(puzzle, at, fenAt, uci);
    if (v.ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setBadge({ square: move.to, mark: 'right' });
      if (v.done) {
        play('right');
        onDone(misses === 0 && !hint ? 'first-try' : 'solved');
        return;
      }
      setSay({ text: 'Yes. Keep going.', tone: 'right' });
      setShown(false);
      if (drill) setHint(false); // a drill's hint is for one move, not the rest of the line
      setBusy(true);
      setTimeout(async () => {
        if (!alive.current) return;
        const r = sq(v.reply)!;
        setBadge(undefined);
        await board.current?.move({ ...r, promotion: v.reply![4] as never });
        setAt((a) => a + 2);
        setBusy(false);
      }, 520);
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    play('wrong');
    setBadge({ square: move.to, mark: 'wrong' });
    // Once the right move is shown, further wrong moves here are the same miss, not new ones.
    const said = shown ? undefined : onMiss?.({ fen: fenAt, lastMove: lastAt, uci, expected: expected! });
    const n = misses + 1;
    setMisses(n);
    if (drill) {
      const right = new Chess(fenAt).move({ from: expected!.slice(0, 2), to: expected!.slice(2, 4), promotion: expected![4] }).san;
      setShown(true);
      setSay({ text: `${said ?? 'Not this one.'} The line goes ${words ? sanWords(right) : right}: play it to go on.`, tone: 'wrong' });
    } else {
      if (n >= 2) setHint(true);
      setSay({ text: said ?? 'Not this one. Look again.', tone: 'wrong' });
    }
    setBusy(true);
    setTimeout(() => {
      if (!alive.current) return;
      setBadge(undefined);
      board.current?.resetBoard(fenAt, { lastMove: sq(lastAt) });
      setBusy(false);
      // Two misses: what the lit square is for.
      if (!drill && n >= 2) sayHint();
    }, 700);
  }

  const piece = expected ? new Chess(fenAt).get(expected.slice(0, 2) as Square) : undefined;
  function sayHint() {
    if (piece) setSay({ text: `Try your ${NAME[piece.type]} on ${expected!.slice(0, 2)}.`, tone: 'hint' });
  }

  /** Plays the line from a step on, slowly enough to follow. */
  async function walk(from: number) {
    for (const s of steps.slice(from)) {
      await new Promise((r) => setTimeout(r, 650));
      if (!alive.current) return;
      await board.current?.move({ ...sq(s.uci)!, promotion: s.uci[4] as never });
    }
  }

  async function reveal() {
    setBusy(true);
    setSay(undefined);
    setBadge(undefined);
    board.current?.resetBoard(fenAt, { lastMove: sq(lastAt) });
    await walk(at);
    if (!alive.current) return;
    setBusy(false);
    onDone('revealed');
  }

  /** The whole answer again, from the start. */
  async function replay() {
    setBusy(true);
    setBadge(undefined);
    board.current?.resetBoard(puzzle.fen, { lastMove: sq(puzzle.lastMove) });
    await walk(0);
    if (alive.current) setBusy(false);
  }

  return {
    solver,
    busy,
    replay: () => void replay(),
    steps,
    say,
    board: (
      <Chessboard ref={board} boardSize={size} fen={puzzle.fen} flipped={solver === 'b'} gestureEnabled={solving && !busy} badge={badge} onMove={onMove} />
    ),
    castle: busy || !solving ? null : <CastleButtons fen={fenAt} onCastle={(uci) => board.current?.move(sq(uci)!)} />,
    controls: [
      {
        label: 'Hint',
        icon: Lightbulb,
        off: busy || hint || shown,
        onPress: () => {
          setHint(true);
          sayHint();
        },
      },
      { label: 'Show me', icon: Eye, off: busy, onPress: () => void reveal() },
    ],
  };
}

/** A puzzle among other things on a page. */
export function PuzzleBoard(props: Solving) {
  const p = usePuzzle(props);
  return (
    <View className="gap-3">
      <View className="items-center">{p.board}</View>
      {!props.outcome && (
        <>
          <Say said={p.say} />
          {p.castle}
          <Controls items={p.controls} />
        </>
      )}
    </View>
  );
}
