import { BOARD_COLORS } from '@/components/puzzle-board';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { collectMoves, goalMove, judgeGoal, pawnsLeft, shortestCollect, whiteAgain, type CollectTask, type MoveTask, type QuizTask, type Task } from '@lib/basics';
import * as Haptics from 'expo-haptics';
import * as React from 'react';
import { View } from 'react-native';
import Chessboard, { type ChessboardRef, type MoveResult } from '@/components/chess-board';

// One task of a Start here lesson on the board: take all the pawns, play a move that does what the
// prompt asks, or answer a question about a position. Judged by the rules, no engine. Key it by task.

type Square = Parameters<ChessboardRef['highlight']>[0]['square'];
// Dark enough to show on both square colours.
const REACH = 'rgba(15, 23, 42, 0.3)';
const HINT = 'rgba(255, 200, 61, 0.55)';
const sq = (uci?: string) => (uci ? { from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square } : null);

/** `onDone` gets the moves it took when the task counts them. */
export function TaskView({ task, size, onDone }: { task: Task; size: number; onDone: (moves?: number) => void }) {
  if (task.kind === 'collect') return <Collect task={task} size={size} onDone={onDone} />;
  if (task.kind === 'move') return <MoveGoal task={task} size={size} onDone={onDone} />;
  return <Quiz task={task} size={size} onDone={onDone} />;
}

function Collect({ task, size, onDone }: { task: CollectTask; size: number; onDone: (moves: number) => void }) {
  const board = React.useRef<ChessboardRef>(null);
  const [fen, setFen] = React.useState(task.fen);
  // Moves played, plus one for each hint: otherwise "Show me" would play the shortest way for you.
  const [moves, setMoves] = React.useState(0);
  const [hints, setHints] = React.useState(0);
  const [hinted, setHinted] = React.useState(false);
  const [message, setMessage] = React.useState<string>();
  const [finished, setFinished] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  // The squares your piece can reach from here, shaded: the lesson is how each piece moves.
  const shade = React.useCallback((f: string, hint?: string) => {
    setTimeout(() => {
      // Only the lesson's piece (the king itself in the king lesson), not the king tucked in the corner.
      const moves = collectMoves(f);
      const piece = moves.find((m) => m.piece !== 'k')?.piece ?? 'k';
      for (const m of moves) if (m.piece === piece) board.current?.highlight({ square: m.to as Square, color: REACH });
      if (hint) for (const s of [hint.slice(0, 2), hint.slice(2, 4)]) board.current?.highlight({ square: s as Square, color: HINT });
    }, 60);
  }, []);

  React.useEffect(() => {
    board.current?.resetBoard(task.fen);
    shade(task.fen);
  }, [task.fen, shade]);

  function onMove({ move }: MoveResult) {
    if (move.color !== 'w' || finished) return;
    setBusy(true);
    if (move.captured === 'k') {
      // chess.js would let a piece take the king; the rules don't.
      setMessage('Kings are never taken. Go for the pawns.');
      setTimeout(() => {
        board.current?.resetBoard(fen);
        shade(fen);
        setBusy(false);
      }, 400);
      return;
    }
    const next = whiteAgain(move.after);
    const n = moves + 1;
    setMoves(n);
    setHinted(false);
    setFen(next);
    if (!pawnsLeft(next)) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setFinished(true);
      setBusy(false);
      setMessage(
        n <= task.best
          ? `All taken in ${n} ${n === 1 ? 'move' : 'moves'}: the shortest way.`
          : `All taken in ${n} moves${hints ? ', counting hints' : ''}. It can be done in ${task.best}.`
      );
      onDone(n);
      return;
    }
    setMessage(move.captured ? `Got one. ${pawnsLeft(next)} to go.` : undefined);
    // Black never moves: hand the turn straight back.
    setTimeout(() => {
      board.current?.resetBoard(next, { lastMove: { from: move.from, to: move.to } });
      shade(next);
      setBusy(false);
    }, 250);
  }

  function restart() {
    setFen(task.fen);
    setMoves(0);
    setHints(0);
    setHinted(false);
    setFinished(false);
    setMessage(undefined);
    board.current?.resetBoard(task.fen);
    shade(task.fen);
  }

  function hint() {
    const route = shortestCollect(fen);
    if (!route?.first) {
      // A pawn pushed past its target can't go back: say so rather than point at nothing.
      setMessage("This can't be finished from here. Tap Start again.");
      return;
    }
    board.current?.resetBoard(fen);
    shade(fen, route.first);
    if (!hinted) {
      setHinted(true);
      setHints((h) => h + 1);
      setMoves((m) => m + 1);
    }
    setMessage('Try the yellow move. A hint counts as a move.');
  }

  return (
    <View className="gap-3">
      <Text className="font-bold">{task.prompt}</Text>
      <View className="items-center">
        <Chessboard ref={board} boardSize={size} fen={task.fen} gestureEnabled={!finished && !busy} colors={BOARD_COLORS} durations={{ move: 120 }} onMove={onMove} />
      </View>
      <Text className="text-center text-sm text-muted-foreground">
        {message ?? (moves ? `${moves} ${moves === 1 ? 'move' : 'moves'} so far` : 'Shaded squares: where your piece can go.')}
      </Text>
      <View className="flex-row gap-2">
        <Button variant="outline" className="flex-1" disabled={busy} onPress={restart}>
          <Text>Start again</Text>
        </Button>
        {!finished && (
          <Button variant="outline" className="flex-1" disabled={busy} onPress={hint}>
            <Text>Show me</Text>
          </Button>
        )}
      </View>
    </View>
  );
}

function MoveGoal({ task, size, onDone }: { task: MoveTask; size: number; onDone: () => void }) {
  const board = React.useRef<ChessboardRef>(null);
  const [message, setMessage] = React.useState<string>();
  const [misses, setMisses] = React.useState(0);
  const [finished, setFinished] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const reset = React.useCallback(() => board.current?.resetBoard(task.fen, { lastMove: sq(task.lastMove) }), [task]);

  React.useEffect(reset, [reset]);

  function onMove({ move }: MoveResult) {
    if (move.color !== 'w' || finished) return;
    const r = judgeGoal(task.fen, move.from + move.to + (move.promotion ?? ''), task.goal);
    if (r.ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setFinished(true);
      setMessage(task.goal === 'mate' ? 'Checkmate!' : 'Yes, that’s it.');
      onDone();
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    setMisses((n) => n + 1);
    setMessage(r.message);
    setBusy(true);
    setTimeout(() => {
      reset();
      setBusy(false);
    }, 600);
  }

  function hint() {
    const m = goalMove(task.fen, task.goal);
    reset();
    setTimeout(() => {
      for (const s of m ? [m.slice(0, 2), m.slice(2, 4)] : []) board.current?.highlight({ square: s as Square, color: HINT });
    }, 60);
    setMessage('Play the yellow move.');
  }

  return (
    <View className="gap-3">
      <Text className="font-bold">{task.prompt}</Text>
      <View className="items-center">
        <Chessboard ref={board} boardSize={size} fen={task.fen} gestureEnabled={!finished && !busy} colors={BOARD_COLORS} durations={{ move: 120 }} onMove={onMove} />
      </View>
      {message && <Text className="text-center text-sm text-muted-foreground">{message}</Text>}
      {!finished && misses >= 1 && (
        <Button variant="outline" disabled={busy} onPress={hint}>
          <Text>Show me</Text>
        </Button>
      )}
    </View>
  );
}

function Quiz({ task, size, onDone }: { task: QuizTask; size: number; onDone: () => void }) {
  const [picked, setPicked] = React.useState<number>();
  const right = picked === task.answer;
  return (
    <View className="gap-3">
      <Text className="font-bold">{task.prompt}</Text>
      <View className="items-center">
        <Chessboard boardSize={size} fen={task.fen} gestureEnabled={false} colors={BOARD_COLORS} />
      </View>
      <View className="gap-2">
        {task.options.map((o, i) => (
          <Button
            key={o}
            variant={picked === i ? (right ? 'default' : 'secondary') : 'outline'}
            disabled={right}
            onPress={() => {
              setPicked(i);
              Haptics.notificationAsync(i === task.answer ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error);
              if (i === task.answer) onDone();
            }}>
            <Text>{o}</Text>
          </Button>
        ))}
      </View>
      {picked !== undefined && (
        <Text className={cn('text-sm', right ? 'text-foreground' : 'text-muted-foreground')}>{right ? task.explain : 'Not quite. Look again and try another answer.'}</Text>
      )}
    </View>
  );
}
