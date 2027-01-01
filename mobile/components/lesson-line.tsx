import type { BoardBadge } from '@/components/board/badge';
import { BoardArrows } from '@/components/board-arrows';
import Chessboard, { type ChessboardRef, type MoveResult } from '@/components/chess-board';
import { CoachSays } from '@/components/coach';
import { MoveIcon } from '@/components/game-ui';
import { Controls, Prompt, ResultSheet, Stage, StageBody, useStageBoard } from '@/components/stage';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { recordLessonMiss } from '@/lib/drill';
import { settle } from '@/lib/motion';
import { play as playSound } from '@/lib/sound';
import { cn } from '@/lib/utils';
import { moveSaid, sanWords } from '@lib/levels';
import type { LineMove } from '@lib/opening-lesson';
import type { Side } from '@lib/types';
import type { Square } from 'chess.js';
import * as Haptics from 'expo-haptics';
import { Lightbulb, Play, RotateCcw } from 'lucide-react-native';
import * as React from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

// One line of an opening lesson, twice: first each move is shown with an arrow and its reason and you
// play it; then you play the same moves from memory. The other side's moves are played for you.

const GREEN = '#2ed17a';
const HINT = 'rgba(255, 200, 61, 0.55)';
const sq = (uci: string) => ({ from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square });
const buzz = (ok: boolean) =>
  Haptics.notificationAsync(ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error).catch(() => undefined);

export function LessonLine({
  title,
  line,
  side,
  opening,
  goal,
  beginner,
  memory: startFromMemory,
  onLearned,
  next,
  after,
  follows,
}: {
  /** It takes the place of another lesson on the screen. */
  follows?: boolean;
  title: string;
  line: LineMove[];
  side: Side;
  opening: string;
  /** Said on the last position. */
  goal: string;
  beginner: boolean;
  /** Skip straight to playing it from memory. */
  memory?: boolean;
  /** The line was played from memory, helped or not. */
  onLearned: () => void;
  /** Where to go once it's learned. */
  next: { label: string; onPress: () => void };
  /** Shown under the goal, at the end of the line. */
  after?: React.ReactNode;
}) {
  const [memory, setMemory] = React.useState(!!startFromMemory);
  const [run, setRun] = React.useState(0);
  const start = (m: boolean) => {
    setMemory(m);
    setRun((r) => r + 1);
  };
  return <Run key={`${memory}:${run}`} {...{ title, line, side, opening, goal, beginner, memory, onLearned, next, after }} follows={follows || run > 0} onStart={start} />;
}

function Run({
  title,
  line: given,
  side,
  opening,
  goal,
  beginner,
  memory,
  onLearned,
  next,
  after,
  follows,
  onStart,
}: Omit<Parameters<typeof LessonLine>[0], 'memory'> & { memory: boolean; onStart: (memory: boolean) => void }) {
  // Fixed for the run: recording that it's learned hands the lesson down anew, and the board must stay on the last move.
  const [line] = React.useState(given);
  const size = useStageBoard(200);
  const board = React.useRef<ChessboardRef>(null);
  const [at, setAt] = React.useState(0); // the move to play next
  const [misses, setMisses] = React.useState(0); // on this move
  const [helped, setHelped] = React.useState(false); // anywhere in this run
  const [kept, setKept] = React.useState(0); // positions put in the review deck
  const [message, setMessage] = React.useState<string>();
  const [badge, setBadge] = React.useState<BoardBadge>();
  const busy = React.useRef(false); // a move is on its way: read in onMove, which can fire before a render
  const [moving, setMoving] = React.useState(false);
  const alive = React.useRef(true);
  const cur: LineMove | undefined = line[at];
  const prev: LineMove | undefined = line[at - 1];
  const mine = cur?.color === side;
  const done = !cur;

  const setBusy = (b: boolean) => {
    busy.current = b;
    if (alive.current) setMoving(b);
  };
  React.useEffect(() => {
    alive.current = true;
    board.current?.resetBoard(line[0].before, { lastMove: null });
    return () => {
      alive.current = false;
    };
  }, [line]);

  const play = React.useCallback(
    async (m: LineMove) => {
      busy.current = true;
      setMoving(true);
      await board.current?.move({ ...sq(m.uci), promotion: m.uci[4] as never });
      if (!alive.current) return;
      busy.current = false;
      setMoving(false);
      setMessage(undefined);
      setBadge(undefined);
      setMisses(0);
      setAt(m.ply - line[0].ply + 1);
    },
    [line]
  );

  // The other side's move, after a moment to see yours land.
  React.useEffect(() => {
    if (!cur || mine) return;
    const t = setTimeout(() => play(cur), at === 0 ? 900 : 550);
    return () => clearTimeout(t);
  }, [at, cur, mine, play]);

  const finished = React.useRef(false);
  React.useEffect(() => {
    if (!done || finished.current) return;
    finished.current = true;
    buzz(true);
    playSound('right');
    if (memory) onLearned();
  }, [done, memory, onLearned]);

  const lit = memory && mine && misses === 1;
  const arrow = cur && mine && !moving && (!memory || misses >= 2);
  React.useEffect(() => {
    if (lit && !moving && cur) board.current?.highlight({ square: sq(cur.uci).from, color: HINT });
  }, [lit, moving, cur]);

  function onMove({ move }: MoveResult) {
    if (busy.current || !cur || !mine || move.color !== side) return; // moves we play come through here too
    const uci = move.from + move.to + (move.promotion ?? '');
    if (uci === cur.uci) {
      Haptics.selectionAsync().catch(() => undefined);
      setMessage(undefined);
      setMisses(0);
      if (memory) setBadge({ square: move.to, mark: 'right' });
      setAt(at + 1);
      return;
    }
    buzz(false);
    playSound('wrong');
    setBadge({ square: move.to, mark: 'wrong' });
    const n = misses + 1;
    let said = 'Not that one.';
    if (memory) {
      setHelped(true);
      if (n === 1) {
        const miss = recordLessonMiss({ fen: cur.before, lastMove: prev?.uci, uci, expected: cur.uci }, cur, opening, beginner);
        if (miss.kept) setKept((k) => k + 1);
        said = miss.message;
      } else said = `${moveSaid(move.san, beginner)} isn’t it either.`;
    }
    setMisses(n);
    setMessage(memory ? `${said} ${n === 1 ? 'The piece to move is lit up.' : 'Follow the arrow.'}` : `${said} Follow the green arrow.`);
    setBusy(true);
    setTimeout(() => {
      if (!alive.current) return;
      setBadge(undefined);
      board.current?.resetBoard(cur.before, { lastMove: prev ? sq(prev.uci) : null });
      setBusy(false);
    }, 650);
  }

  const hint = () => {
    setHelped(true);
    setMisses((m) => m + 1);
    setMessage(misses === 0 ? 'The piece to move is lit up.' : 'Follow the arrow.');
  };

  const reply = side === 'w' ? 'Black replies' : 'White moves';
  // Just starting: the move in words, then how it's written.
  const words = cur && mine && !memory && beginner ? sanWords(cur.san).replace(/^./, (c) => c.toUpperCase()) : undefined;

  return (
    <Stage follows={follows} done={at} total={line.length}>
      <StageBody
        prompt={
          <View className="h-[84px] justify-center">
            <Prompt
              side={side}
              eyebrow={done ? 'All the moves' : memory ? `${title} · from memory` : title}
              title={done ? title : !mine ? reply : memory ? 'Your move' : (words ?? `Play ${cur.label}`)}>
              {words && `Written ${cur!.label}`}
            </Prompt>
          </View>
        }
        board={
          <View style={{ width: size, height: size }}>
            <Chessboard
              ref={board}
              boardSize={size}
              fen={line[0].before}
              flipped={side === 'b'}
              gestureEnabled={!!mine && !moving}
              badge={badge}
              onMove={onMove}>
              {arrow && <BoardArrows size={size} flipped={side === 'b'} arrows={[{ ...sq(cur.uci), color: GREEN }]} />}
            </Chessboard>
          </View>
        }
        say={null}
        below={
          done ? undefined : (
            <CoachSays className="min-h-[52px] justify-center">
              <Animated.View key={`${at}:${message}`} entering={settle} className="gap-2">
                {prev && prev.color !== side && mine && (
                  <View className="flex-row gap-2">
                    {prev.mistake && <MoveIcon cls="mistake" size={22} />}
                    <Text className="flex-1 leading-6 text-muted-foreground">
                      <Text className="font-extrabold text-foreground">{prev.label}</Text> {prev.note}
                    </Text>
                  </View>
                )}
                {mine ? (
                  <Text className={cn('leading-6', message ? 'font-bold text-gold' : 'font-semibold')} accessibilityLiveRegion="polite">
                    {message ?? (memory ? 'What do you play?' : cur.note)}
                  </Text>
                ) : (
                  <Text className="leading-6 text-muted-foreground">{prev && !memory ? prev.note : 'Watch what they play.'}</Text>
                )}
              </Animated.View>
            </CoachSays>
          )
        }
        actions={
          <Controls
            items={[
              { label: 'Start over', icon: RotateCcw, off: at === 0, onPress: () => onStart(memory) },
              memory && misses < 2
                ? { label: 'Hint', icon: Lightbulb, off: !mine || moving, onPress: hint }
                : { label: 'Play it for me', icon: Play, off: !mine || moving, onPress: () => cur && !busy.current && void play(cur) },
            ]}
          />
        }
        sheet={
          done && (
            <ResultSheet
              grade={memory && !helped ? 'first-try' : 'solved'}
              title={!memory ? 'That’s the line' : helped ? 'You know the line' : 'Every move from memory!'}
              note={goal}
              next={memory ? next.label : 'Now from memory'}
              onNext={memory ? next.onPress : () => onStart(true)}
              extra={
                <Button variant="secondary" onPress={() => onStart(false)}>
                  <Text numberOfLines={1}>{memory ? 'Learn it again' : 'See it again'}</Text>
                </Button>
              }>
              {memory && kept > 0 ? (
                <Text className="text-[15px] leading-[21px] text-foreground/70">
                  {kept === 1 ? 'One position comes' : `${kept} positions come`} back in your review tomorrow.
                </Text>
              ) : null}
              {memory ? after : null}
            </ResultSheet>
          )
        }
      />
    </Stage>
  );
}
