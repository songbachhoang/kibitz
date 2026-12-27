import { BOARD_COLORS } from '@/lib/theme';
import { CastleButtons } from '@/components/castle-buttons';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { judge, solution, type Puzzle } from '@lib/practice';
import type { Grade } from '@lib/srs';
import { NAME } from '@lib/tactics';
import { Chess } from 'chess.js';
import * as Haptics from 'expo-haptics';
import * as React from 'react';
import { View } from 'react-native';
import Chessboard, { type ChessboardRef, type MoveResult } from '@/components/chess-board';

// One board for the app's puzzles: a card in your review deck, a practice puzzle, an opening drill (a
// review's moments have their own, in app/game/[id]/moments.tsx). Plays the opponent's replies, gives a
// hint after two misses, shows the answer. In a drill, a wrong move is corrected at once: the board
// shows the move and you play it.
// Key it by puzzle id: it keeps its own progress through the line.
export { BOARD_COLORS };
export const OUTCOME: Record<Grade, string> = { 'first-try': 'Found first try', solved: 'Found', revealed: 'Shown' };

type Square = Parameters<ChessboardRef['highlight']>[0]['square'];
const sq = (uci?: string) => (uci ? { from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square } : null);
const HINT = 'rgba(255, 200, 61, 0.55)';

export function PuzzleBoard({
  puzzle,
  size,
  outcome,
  onDone,
  wrongMessage,
  drill,
  onMiss,
}: {
  puzzle: Puzzle;
  size: number;
  /** Set once solved or shown: the board shows the final position. */
  outcome?: Grade;
  onDone: (o: Grade) => void;
  /** A custom message for a wrong move, e.g. "That's the move from the game." */
  wrongMessage?: (uci: string) => string | undefined;
  /** Drill mode: after a wrong move, show the right one and have it played before going on. */
  drill?: boolean;
  /**
   * Every wrong move, with the position it was played in and the move expected there. May return what
   * to say about the move (instead of `wrongMessage`).
   */
  onMiss?: (miss: { fen: string; lastMove?: string; uci: string; expected: string }) => string | undefined;
}) {
  const board = React.useRef<ChessboardRef>(null);
  const steps = React.useMemo(() => solution(puzzle), [puzzle]);
  const solver = puzzle.fen.split(' ')[1] as 'w' | 'b';
  const [at, setAt] = React.useState(0); // index in the line of the move to find
  const [misses, setMisses] = React.useState(0);
  const [hint, setHint] = React.useState(false);
  const [shown, setShown] = React.useState(false); // drill: the right move is on the board to be played
  const [message, setMessage] = React.useState<string>();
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

  const showHint = React.useCallback(() => {
    if (expected) board.current?.highlight({ square: expected.slice(0, 2) as Square, color: HINT });
  }, [expected]);

  // First show: the puzzle, or the final position when coming back to a finished one.
  React.useEffect(() => {
    if (outcome) {
      const last = steps.at(-1)!;
      board.current?.resetBoard(last.after, { lastMove: sq(last.uci) });
    } else board.current?.resetBoard(puzzle.fen, { lastMove: sq(puzzle.lastMove) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    if (hint && solving && !busy) showHint();
  }, [hint, solving, busy, showHint]);

  React.useEffect(() => {
    if (!shown || !solving || busy || !expected) return;
    board.current?.highlight({ square: expected.slice(0, 2) as Square, color: HINT });
    board.current?.highlight({ square: expected.slice(2, 4) as Square, color: HINT });
  }, [shown, solving, busy, expected]);

  function onMove({ move }: MoveResult) {
    if (move.color !== solver || !solving || busyRef.current) return; // our own replies come through here too
    const uci = move.from + move.to + (move.promotion ?? '');
    const v = judge(puzzle, at, fenAt, uci);
    if (v.ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (v.done) {
        setMessage(uci === expected ? undefined : `${move.san} works too.`);
        onDone(misses === 0 && !hint ? 'first-try' : 'solved');
        return;
      }
      setMessage('Right. Keep going.');
      setShown(false);
      if (drill) setHint(false); // a drill's hint is for one move, not the rest of the line
      setBusy(true);
      setTimeout(async () => {
        const r = sq(v.reply)!;
        await board.current?.move({ ...r, promotion: v.reply![4] as never });
        setAt((a) => a + 2);
        setBusy(false);
      }, 350);
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    // Once the right move is shown, further wrong moves here are the same miss, not new ones.
    const said = (shown ? undefined : onMiss?.({ fen: fenAt, lastMove: lastAt, uci, expected: expected! })) || wrongMessage?.(uci);
    const n = misses + 1;
    setMisses(n);
    if (drill) {
      const right = new Chess(fenAt).move({ from: expected!.slice(0, 2), to: expected!.slice(2, 4), promotion: expected![4] }).san;
      setShown(true);
      setMessage(`${said ?? 'Not this one.'} The line goes ${right}: play it to go on.`);
    } else {
      if (n >= 2) setHint(true);
      setMessage(said ?? 'Not this one. Try again.');
    }
    setBusy(true);
    setTimeout(() => {
      board.current?.resetBoard(fenAt, { lastMove: sq(lastAt) });
      setBusy(false);
    }, 450);
  }

  async function reveal() {
    setBusy(true);
    setMessage(undefined);
    board.current?.resetBoard(fenAt, { lastMove: sq(lastAt) });
    for (const s of steps.slice(at)) {
      await new Promise((r) => setTimeout(r, 380));
      if (!alive.current) return;
      await board.current?.move({ ...sq(s.uci)!, promotion: s.uci[4] as never });
    }
    if (!alive.current) return;
    setBusy(false);
    onDone('revealed');
  }

  const piece = expected ? new Chess(fenAt).get(expected.slice(0, 2) as Square) : undefined;
  return (
    <View className="gap-3">
      <View className="items-center">
        <Chessboard
          ref={board}
          boardSize={size}
          fen={puzzle.fen}
          flipped={solver === 'b'}
          gestureEnabled={solving && !busy}
          colors={BOARD_COLORS}
          durations={{ move: 120 }}
          onMove={onMove}
        />
      </View>
      {message && <Text className="text-center text-sm text-muted-foreground">{message}</Text>}
      {solving && (
        <View className="gap-2">
          {!busy && <CastleButtons fen={fenAt} onCastle={(uci) => board.current?.move(sq(uci)!)} />}
          {hint && !shown && piece && (
            <Text className="text-center text-sm">
              Hint: move your {NAME[piece.type]} on {expected!.slice(0, 2)}.
            </Text>
          )}
          <View className="flex-row gap-2">
            {!hint && !shown && (
              <Button variant="outline" className="flex-1" disabled={busy} onPress={() => setHint(true)}>
                <Text>Hint</Text>
              </Button>
            )}
            <Button variant="outline" className="flex-1" disabled={busy} onPress={reveal}>
              <Text>Show the answer</Text>
            </Button>
          </View>
        </View>
      )}
    </View>
  );
}
