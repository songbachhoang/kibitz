import { BoardArrows } from '@/components/board-arrows';
import { Footer, MoveIcon, ResultBanner, RunBar } from '@/components/game-ui';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { recordLessonMiss } from '@/lib/drill';
import { BOARD_COLORS } from '@/lib/theme';
import { sanWords } from '@lib/levels';
import type { LineMove } from '@lib/opening-lesson';
import type { Side } from '@lib/types';
import type { Square } from 'chess.js';
import * as Haptics from 'expo-haptics';
import * as React from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import Chessboard, { type ChessboardRef, type MoveResult } from '@/components/chess-board';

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
}: {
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
  return <Run key={`${memory}:${run}`} {...{ title, line, side, opening, goal, beginner, memory, onLearned, next, after }} onStart={start} />;
}

function Run({
  title,
  line,
  side,
  opening,
  goal,
  beginner,
  memory,
  onLearned,
  next,
  after,
  onStart,
}: Omit<Parameters<typeof LessonLine>[0], 'memory'> & { memory: boolean; onStart: (memory: boolean) => void }) {
  const { width } = useWindowDimensions();
  const size = Math.floor((width - 32) / 8) * 8;
  const board = React.useRef<ChessboardRef>(null);
  const [at, setAt] = React.useState(0); // the move to play next
  const [misses, setMisses] = React.useState(0); // on this move
  const [helped, setHelped] = React.useState(false); // anywhere in this run
  const [kept, setKept] = React.useState(0); // positions put in the review deck
  const [message, setMessage] = React.useState<string>();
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
      setAt(at + 1);
      return;
    }
    buzz(false);
    const n = misses + 1;
    let said = 'Not that one.';
    if (memory) {
      setHelped(true);
      if (n === 1) {
        const miss = recordLessonMiss({ fen: cur.before, lastMove: prev?.uci, uci, expected: cur.uci }, cur, opening);
        if (miss.kept) setKept((k) => k + 1);
        said = miss.message;
      } else said = `${move.san} isn’t it either.`;
    }
    setMisses(n);
    setMessage(memory ? `${said} ${n === 1 ? 'The piece to move is lit up.' : 'Follow the arrow.'}` : `${said} Follow the green arrow.`);
    setBusy(true);
    setTimeout(() => {
      board.current?.resetBoard(cur.before, { lastMove: prev ? sq(prev.uci) : null });
      setBusy(false);
    }, 450);
  }

  const hint = () => {
    setHelped(true);
    setMisses((m) => m + 1);
    setMessage(misses === 0 ? 'The piece to move is lit up.' : 'Follow the arrow.');
  };

  const head = done
    ? memory
      ? title
      : 'That’s the line'
    : mine
      ? memory
        ? 'Your move'
        : `Play ${cur.label}`
      : side === 'w'
        ? 'Black replies'
        : 'White moves';
  const sub = done ? (memory ? 'From memory' : title) : mine && !memory && beginner ? sanWords(cur.san) : memory ? `From memory · ${title}` : title;

  return (
    <>
      <View className="px-4 pb-3 pt-1">
        <RunBar done={at} total={line.length} />
      </View>
      <ScrollView contentContainerClassName="gap-3 px-4 pb-6" contentInsetAdjustmentBehavior="never">
        <View className="min-h-[56px] gap-0.5">
          <Text className="text-2xl font-black" numberOfLines={1}>
            {head}
          </Text>
          <Text className="text-muted-foreground" numberOfLines={1}>
            {sub}
          </Text>
        </View>
        <View style={{ width: size, height: size }} className="self-center overflow-hidden rounded-[6px]">
          <Chessboard
            ref={board}
            boardSize={size}
            fen={line[0].before}
            flipped={side === 'b'}
            colors={BOARD_COLORS}
            durations={{ move: 160 }}
            gestureEnabled={!!mine && !moving}
            onMove={onMove}
          />
          {arrow && <BoardArrows size={size} flipped={side === 'b'} arrows={[{ ...sq(cur.uci), color: GREEN }]} />}
        </View>

        {done ? (
          <>
            {memory && (
              <ResultBanner grade={helped ? 'solved' : 'first-try'}>
                <Text className="text-sm font-semibold">
                  {helped
                    ? kept
                      ? `${kept === 1 ? 'One position comes' : `${kept} positions come`} back in your review tomorrow.`
                      : 'You got through the whole line.'
                    : 'Every move from memory.'}
                </Text>
              </ResultBanner>
            )}
            <Card className="px-4 py-4">
              <Text className="leading-6">{goal}</Text>
            </Card>
            {after}
          </>
        ) : (
          <Card className="min-h-[112px] gap-2 px-4 py-3">
            {prev && prev.color !== side && mine && (
              <View className="flex-row gap-2">
                {prev.mistake && <MoveIcon cls="mistake" size={22} />}
                <Text className="flex-1 leading-6 text-muted-foreground">
                  <Text className="font-extrabold">{prev.label}</Text> {prev.note}
                </Text>
              </View>
            )}
            {mine && (
              <Text className="text-[17px] font-semibold leading-6" accessibilityLiveRegion="polite">
                {message ? message : memory ? 'What do you play?' : cur.note}
              </Text>
            )}
            {!mine && prev && !memory && <Text className="leading-6 text-muted-foreground">{prev.note}</Text>}
          </Card>
        )}
      </ScrollView>

      <Footer>
        {done ? (
          <>
            <Button variant="secondary" className="flex-1" onPress={() => onStart(false)}>
              <Text>{memory ? 'Learn it again' : 'See it again'}</Text>
            </Button>
            {memory ? (
              <Button className="flex-1" onPress={next.onPress}>
                <Text numberOfLines={1}>{next.label}</Text>
              </Button>
            ) : (
              <Button className="flex-1" onPress={() => onStart(true)}>
                <Text>From memory</Text>
              </Button>
            )}
          </>
        ) : (
          <>
            <Button variant="secondary" className="flex-1" onPress={() => onStart(memory)}>
              <Text>Start over</Text>
            </Button>
            {memory && misses < 2 ? (
              <Button variant="gold" className="flex-1" disabled={!mine || moving} onPress={hint}>
                <Text>Hint</Text>
              </Button>
            ) : (
              <Button className="flex-1" disabled={!mine || moving} onPress={() => cur && !busy.current && play(cur)}>
                <Text>Play it for me</Text>
              </Button>
            )}
          </>
        )}
      </Footer>
    </>
  );
}
