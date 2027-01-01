import type { BoardBadge } from '@/components/board/badge';
import Chessboard, { type ChessboardRef, type MoveResult } from '@/components/chess-board';
import { CoachSays } from '@/components/coach';
import { Controls, Prompt, ResultSheet, Stage, StageBody, useStageBoard } from '@/components/stage';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useLevel } from '@/lib/level';
import { play } from '@/lib/sound';
import { cn } from '@/lib/utils';
import type { LineMove } from '@lib/opening-lesson';
import type { FamousGame } from '@lib/opening-lessons';
import { moveSaid } from '@lib/levels';
import { NAME } from '@lib/tactics';
import type { Side } from '@lib/types';
import { Chess, type Square } from 'chess.js';
import * as Haptics from 'expo-haptics';
import { Eye, Lightbulb } from 'lucide-react-native';
import * as React from 'react';
import { View } from 'react-native';

// A famous game with the opening: it plays itself from one note to the next, and stops once for you to
// find the move that was played.

const HINT = 'rgba(255, 200, 61, 0.55)';
const sq = (uci: string) => ({ from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square });
const RESULT = { '1-0': 'White won', '0-1': 'Black won', '1/2-1/2': 'Draw' };

export function LessonGame({ follows, game, line, side, onSeen, onDone }: { follows?: boolean; game: FamousGame; line: LineMove[]; side: Side; onSeen: () => void; onDone: () => void }) {
  const beginner = useLevel() === 'beginner';
  const size = useStageBoard(200);
  const [badge, setBadge] = React.useState<BoardBadge>();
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
      setBadge(undefined);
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
      setBadge({ square: move.to, mark: 'right' });
      play('right');
      setMessage(undefined);
      setAt(at + 1);
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
    play('wrong');
    setBadge({ square: move.to, mark: 'wrong' });
    setMisses((n) => n + 1);
    setMessage(`${moveSaid(move.san, beginner)} wasn’t the move in the game. The piece that moved is lit up.`);
    busy.current = true;
    setMoving(true);
    setTimeout(() => {
      if (!alive.current) return;
      setBadge(undefined);
      position(at);
      busy.current = false;
      setMoving(false);
    }, 650);
  }

  function show() {
    setFound('shown');
    setMessage(undefined);
    step(answer);
  }
  function back() {
    setPlaying(false);
    setBadge(undefined);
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
    <Stage follows={follows} done={at} total={line.length} count={`${Math.ceil(at / 2)}/${Math.ceil(line.length / 2)}`}>
      <StageBody
        prompt={
          <View className="h-[84px] justify-center">
            <Prompt
              side={asking ? answer.color : undefined}
              eyebrow={`${game.white} – ${game.black}, ${game.event} ${game.year}`}
              title={asking ? 'What would you play?' : last ? last.label : game.name}
            />
          </View>
        }
        board={
          <Chessboard
            ref={board}
            boardSize={size}
            fen={line[0].before}
            flipped={side === 'b'}
            gestureEnabled={asking && !moving}
            badge={badge}
            onMove={onMove}
          />
        }
        say={null}
        below={
          done ? undefined : (
            <CoachSays className="min-h-[52px] gap-2 justify-center">
              {asking ? (
                <>
                  {last?.note && <Text className="leading-6 text-muted-foreground">{last.note}</Text>}
                  <Text className={cn('leading-6', message ? 'font-bold text-gold' : 'font-semibold')} accessibilityLiveRegion="polite">
                    {message ?? game.ask.prompt}
                  </Text>
                </>
              ) : (
                <>
                  {found === 'you' && at === game.ask.ply && <Text className="font-extrabold text-primary">You found it.</Text>}
                  <Text className={cn('leading-6', at > 0 && !last?.note && 'text-muted-foreground')} accessibilityLiveRegion="polite">
                    {said ?? game.intro}
                  </Text>
                </>
              )}
            </CoachSays>
          )
        }
        actions={
          asking ? (
            <Controls
              items={[
                {
                  label: 'Hint',
                  icon: Lightbulb,
                  off: moving || misses >= 1,
                  onPress: () => {
                    setMisses(1);
                    setMessage(piece ? `It’s a ${NAME[piece.type]} move. The piece is lit up.` : undefined);
                  },
                },
                { label: 'Show me', icon: Eye, off: moving, onPress: show },
              ]}
            />
          ) : (
            <View className="flex-row gap-2.5">
              <Button variant="secondary" className="flex-1" disabled={at === 0 || moving || playing} onPress={back}>
                <Text>Back</Text>
              </Button>
              <Button className="flex-1" onPress={() => setPlaying((p) => !p)}>
                <Text>{playing ? 'Pause' : at === 0 ? 'Play' : 'Go on'}</Text>
              </Button>
            </View>
          )
        }
        sheet={
          done && (
            <ResultSheet
              grade="solved"
              title={RESULT[game.result]}
              note={game.end}
              next="Done"
              onNext={onDone}
              extra={
                <Button variant="secondary" onPress={back}>
                  <Text>Back</Text>
                </Button>
              }>
              {last?.note ? <Text className="text-[15px] leading-[21px] text-foreground/70">{last.note}</Text> : null}
            </ResultSheet>
          )
        }
      />
    </Stage>
  );
}
