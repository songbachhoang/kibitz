import { Footer, RunBar } from '@/components/game-ui';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { BOARD_COLORS } from '@/lib/theme';
import { cn } from '@/lib/utils';
import type { LineMove } from '@lib/opening-lesson';
import type { FamousGame } from '@lib/opening-lessons';
import { NAME } from '@lib/tactics';
import type { Side } from '@lib/types';
import { Chess, type Square } from 'chess.js';
import * as Haptics from 'expo-haptics';
import * as React from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import Chessboard, { type ChessboardRef, type MoveResult } from '@/components/chess-board';

// A famous game with the opening: it plays itself from one note to the next, and stops once for you to
// find the move that was played.

const HINT = 'rgba(255, 200, 61, 0.55)';
const sq = (uci: string) => ({ from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square });
const RESULT = { '1-0': 'White won', '0-1': 'Black won', '1/2-1/2': 'Draw' };

export function LessonGame({ game, line, side, onSeen, onDone }: { game: FamousGame; line: LineMove[]; side: Side; onSeen: () => void; onDone: () => void }) {
  const { width } = useWindowDimensions();
  const size = Math.floor((width - 32) / 8) * 8;
  const board = React.useRef<ChessboardRef>(null);
  const [at, setAt] = React.useState(0); // moves played
  const [playing, setPlaying] = React.useState(false);
  const [found, setFound] = React.useState<'you' | 'shown'>();
  const [misses, setMisses] = React.useState(0);
  const [message, setMessage] = React.useState<string>();
  const [moving, setMoving] = React.useState(false);
  const busy = React.useRef(false);
  const alive = React.useRef(true);
  const last: LineMove | undefined = line[at - 1];
  const done = at === line.length;
  const asking = !found && at === game.ask.ply - 1;
  const answer = line[game.ask.ply - 1];
  // While it plays on, the last note stays, dimmed.
  const said = line.slice(0, at).findLast((m) => m.note)?.note;

  React.useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const step = React.useCallback(
    async (m: LineMove) => {
      busy.current = true;
      setMoving(true);
      await board.current?.move({ ...sq(m.uci), promotion: m.uci[4] as never });
      if (!alive.current) return;
      busy.current = false;
      setMoving(false);
      setAt(m.ply + 1);
      // Stops to be read, and before the move to find.
      if (m.note || m.ply + 1 === line.length || m.ply + 2 === game.ask.ply) setPlaying(false);
    },
    [line, game.ask.ply]
  );

  React.useEffect(() => {
    if (!playing || done || asking || busy.current) return;
    const t = setTimeout(() => step(line[at]), 260);
    return () => clearTimeout(t);
  }, [playing, at, asking, done, line, step]);

  const seen = React.useRef(false);
  React.useEffect(() => {
    if (!done || seen.current) return;
    seen.current = true;
    onSeen();
  }, [done, onSeen]);

  React.useEffect(() => {
    if (asking && misses >= 1 && !moving) board.current?.highlight({ square: sq(answer.uci).from, color: HINT });
  }, [asking, misses, moving, answer.uci]);

  const position = (n: number) => board.current?.resetBoard(n ? line[n - 1].after : line[0].before, { lastMove: n ? sq(line[n - 1].uci) : null });

  function onMove({ move }: MoveResult) {
    if (!asking || busy.current || move.color !== answer.color) return;
    if (move.from + move.to + (move.promotion ?? '') === answer.uci) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      setFound('you');
      setMessage(undefined);
      setAt(at + 1);
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
    setMisses((n) => n + 1);
    setMessage(`${move.san} wasn’t the move in the game. The piece that moved is lit up.`);
    busy.current = true;
    setMoving(true);
    setTimeout(() => {
      position(at);
      busy.current = false;
      if (alive.current) setMoving(false);
    }, 450);
  }

  function show() {
    setFound('shown');
    setMessage(undefined);
    step(answer);
  }
  function back() {
    setPlaying(false);
    setMessage(undefined);
    // To the note before this one, or the start.
    let n = at - 1;
    while (n > 0 && !line[n - 1].note) n--;
    n = Math.max(0, n);
    setAt(n);
    position(n);
  }

  const piece = new Chess(answer.before).get(sq(answer.uci).from);
  return (
    <>
      <View className="px-4 pb-3 pt-1">
        <RunBar done={at} total={line.length} />
      </View>
      <ScrollView contentContainerClassName="gap-3 px-4 pb-6" contentInsetAdjustmentBehavior="never">
        <View className="min-h-[56px] gap-0.5">
          <Text className="text-2xl font-black" numberOfLines={1}>
            {asking ? 'What would you play?' : last ? last.label : game.name}
          </Text>
          <Text className="text-muted-foreground" numberOfLines={1}>
            {game.white} – {game.black}, {game.event} {game.year}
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
            gestureEnabled={asking && !moving}
            onMove={onMove}
          />
        </View>
        {done ? (
          <Card className="gap-2 px-4 py-4">
            <Text className="text-lg font-black">{RESULT[game.result]}</Text>
            {last?.note && <Text className="leading-6 text-muted-foreground">{last.note}</Text>}
            <Text className="leading-6">{game.end}</Text>
          </Card>
        ) : (
          <Card className="min-h-[112px] gap-2 px-4 py-3">
            {asking ? (
              <>
                {last?.note && <Text className="leading-6 text-muted-foreground">{last.note}</Text>}
                <Text className="text-[17px] font-semibold leading-6" accessibilityLiveRegion="polite">
                  {message ?? game.ask.prompt}
                </Text>
              </>
            ) : (
              <>
                {found === 'you' && at === game.ask.ply && <Text className="font-extrabold text-primary">You found it.</Text>}
                <Text className={cn('text-[17px] leading-6', at > 0 && !last?.note && 'text-muted-foreground')} accessibilityLiveRegion="polite">
                  {said ?? game.intro}
                </Text>
              </>
            )}
          </Card>
        )}
      </ScrollView>
      <Footer>
        {done ? (
          <>
            <Button variant="secondary" className="flex-1" onPress={back}>
              <Text>Back</Text>
            </Button>
            <Button className="flex-1" onPress={onDone}>
              <Text>Done</Text>
            </Button>
          </>
        ) : asking ? (
          <>
            <Button variant="secondary" className="flex-1" disabled={moving} onPress={show}>
              <Text>Show me</Text>
            </Button>
            <Button
              variant="gold"
              className="flex-1"
              disabled={moving || misses >= 1}
              onPress={() => {
                setMisses(1);
                setMessage(piece ? `It’s a ${NAME[piece.type]} move. The piece is lit up.` : undefined);
              }}>
              <Text>Hint</Text>
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" className="flex-1" disabled={at === 0 || moving || playing} onPress={back}>
              <Text>Back</Text>
            </Button>
            <Button className="flex-1" onPress={() => setPlaying((p) => !p)}>
              <Text>{playing ? 'Pause' : at === 0 ? 'Play' : 'Go on'}</Text>
            </Button>
          </>
        )}
      </Footer>
    </>
  );
}
