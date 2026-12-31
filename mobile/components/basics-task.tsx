import type { BoardBadge } from '@/components/board/badge';
import { Controls, Prompt, StageBody, type Said } from '@/components/stage';
import { play } from '@/lib/sound';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { collectMoves, goalMove, judgeGoal, pawnsLeft, shortestCollect, whiteAgain, type CollectTask, type MoveTask, type QuizTask, type Task } from '@lib/basics';
import * as Haptics from 'expo-haptics';
import * as React from 'react';
import { Eye, RotateCcw } from 'lucide-react-native';
import { View } from 'react-native';
import Chessboard, { type ChessboardRef, type MoveResult } from '@/components/chess-board';

// One task of a Start here lesson on the board: take all the pawns, play a move that does what the
// prompt asks, or answer a question about a position. Judged by the rules, no engine. Key it by task.

type Square = Parameters<ChessboardRef['highlight']>[0]['square'];
// Dark enough to show on both square colours.
const REACH = 'rgba(15, 23, 42, 0.3)';
const HINT = 'rgba(255, 200, 61, 0.55)';
const sq = (uci?: string) => (uci ? { from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square } : null);

type Props<T> = {
  task: T;
  size: number;
  still?: boolean;
  /** Over the prompt: the lesson. */
  eyebrow: string;
  /** Under it: the idea, on the first task. */
  idea?: string;
  /** Gets the moves it took when the task counts them. */
  onDone: (moves?: number) => void;
  /** Comes up once it's done, with what there is to say about it. */
  sheet: (note?: string) => React.ReactNode;
};

export function TaskView(props: Props<Task>) {
  const { task } = props;
  if (task.kind === 'collect') return <Collect {...props} task={task} />;
  if (task.kind === 'move') return <MoveGoal {...props} task={task} />;
  return <Quiz {...props} task={task} />;
}

function Collect({ task, size, still, eyebrow, idea, onDone, sheet }: Props<CollectTask>) {
  const board = React.useRef<ChessboardRef>(null);
  const [fen, setFen] = React.useState(task.fen);
  // Moves played, plus one for each hint: otherwise "Show me" would play the shortest way for you.
  const [moves, setMoves] = React.useState(0);
  const [hints, setHints] = React.useState(0);
  const [hinted, setHinted] = React.useState(false);
  const [say, setSay] = React.useState<Said>();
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
      play('wrong');
      setSay({ text: 'Kings are never taken. Go for the pawns.', tone: 'wrong' });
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
      play('right');
      setSay({
        text:
          n <= task.best
            ? `All taken in ${n} ${n === 1 ? 'move' : 'moves'}: the shortest way.`
            : `All taken in ${n} moves${hints ? ', counting hints' : ''}. It can be done in ${task.best}.`,
      });
      onDone(n);
      return;
    }
    setSay(move.captured ? { text: `Got one. ${pawnsLeft(next)} to go.`, tone: 'right' } : undefined);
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
    setSay(undefined);
    board.current?.resetBoard(task.fen);
    shade(task.fen);
  }

  function hint() {
    const route = shortestCollect(fen);
    if (!route?.first) {
      // A pawn pushed past its target can't go back: say so rather than point at nothing.
      setSay({ text: 'This can’t be finished from here. Start again.', tone: 'wrong' });
      return;
    }
    board.current?.resetBoard(fen);
    shade(fen, route.first);
    if (!hinted) {
      setHinted(true);
      setHints((h) => h + 1);
      setMoves((m) => m + 1);
    }
    setSay({ text: 'Try the yellow move. A hint counts as a move.', tone: 'hint' });
  }

  return (
    <StageBody
      still={still}
      prompt={
        <Prompt side="w" eyebrow={eyebrow} title={task.prompt}>
          {idea}
        </Prompt>
      }
      board={<Chessboard ref={board} boardSize={size} fen={task.fen} gestureEnabled={!finished && !busy} onMove={onMove} />}
      say={say ?? { text: moves ? `${moves} ${moves === 1 ? 'move' : 'moves'} so far` : 'Shaded squares: where your piece can go.' }}
      actions={
        <Controls
          items={[
            { label: 'Start again', icon: RotateCcw, off: busy || !moves, onPress: restart },
            { label: 'Show me', icon: Eye, off: busy, onPress: hint },
          ]}
        />
      }
      sheet={finished ? sheet(say?.text) : undefined}
    />
  );
}

function MoveGoal({ task, size, still, eyebrow, idea, onDone, sheet }: Props<MoveTask>) {
  const board = React.useRef<ChessboardRef>(null);
  const [say, setSay] = React.useState<Said>();
  const [badge, setBadge] = React.useState<BoardBadge>();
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
      setBadge({ square: move.to, mark: 'right' });
      play('right');
      onDone();
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    play('wrong');
    setBadge({ square: move.to, mark: 'wrong' });
    setSay({ text: r.message, tone: 'wrong' });
    setBusy(true);
    setTimeout(() => {
      setBadge(undefined);
      reset();
      setBusy(false);
    }, 750);
  }

  function hint() {
    const m = goalMove(task.fen, task.goal);
    reset();
    setTimeout(() => {
      for (const s of m ? [m.slice(0, 2), m.slice(2, 4)] : []) board.current?.highlight({ square: s as Square, color: HINT });
    }, 60);
    setSay({ text: 'Play the yellow move.', tone: 'hint' });
  }

  return (
    <StageBody
      still={still}
      prompt={
        <Prompt side="w" eyebrow={eyebrow} title={task.prompt}>
          {idea}
        </Prompt>
      }
      board={<Chessboard ref={board} boardSize={size} fen={task.fen} gestureEnabled={!finished && !busy} badge={badge} onMove={onMove} />}
      say={say}
      actions={<Controls items={[{ label: 'Show me', icon: Eye, off: busy, onPress: hint }]} />}
      sheet={finished ? sheet(task.goal === 'mate' ? 'Checkmate!' : undefined) : undefined}
    />
  );
}

function Quiz({ task, size, still, eyebrow, idea, onDone, sheet }: Props<QuizTask>) {
  const [wrong, setWrong] = React.useState<number[]>([]);
  const [right, setRight] = React.useState(false);
  return (
    <StageBody
      still={still}
      prompt={
        <Prompt eyebrow={eyebrow} title={task.prompt}>
          {idea}
        </Prompt>
      }
      board={<Chessboard boardSize={size} fen={task.fen} gestureEnabled={false} />}
      say={wrong.length ? { text: 'Not quite. Look again.', tone: 'wrong' } : undefined}
      actions={
        <View className="gap-2.5">
          {task.options.map((o, i) => (
            <Button
              key={o}
              variant="secondary"
              disabled={wrong.includes(i)}
              onPress={() => {
                const ok = i === task.answer;
                Haptics.notificationAsync(ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error);
                play(ok ? 'right' : 'wrong');
                if (!ok) return setWrong((w) => [...w, i]);
                setRight(true);
                onDone();
              }}>
              <Text>{o}</Text>
            </Button>
          ))}
        </View>
      }
      sheet={right ? sheet(task.explain) : undefined}
    />
  );
}
