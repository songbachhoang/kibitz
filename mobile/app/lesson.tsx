import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { getLessonSource } from '@/lib/lesson-source';
import { acceptsMove, forSide } from '@lib/analysis';
import { buildLesson, type Chapter, type Lesson, type TurningPoint } from '@lib/lesson';
import type { PositionEval, Side } from '@lib/types';
import * as Haptics from 'expo-haptics';
import { router, Stack } from 'expo-router';
import * as React from 'react';
import { Platform, ScrollView, useWindowDimensions, View } from 'react-native';
import Chessboard, { type ChessboardRef, type MoveResult } from 'react-native-chessboard';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

// A finished review, taught as a lesson: the story of the game, the moments that decided it as
// "find the move" puzzles on the board, then one takeaway. One step per screen.
const BOARD = { white: '#dfe6f2', black: '#7b93b8' };
type Outcome = 'first-try' | 'solved' | 'revealed';
type Square = Parameters<ChessboardRef['highlight']>[0]['square'];

const PHASE: Record<Chapter['phase'], string> = { opening: 'Opening', middlegame: 'Middlegame', endgame: 'Endgame' };
// Book-style annotations read in a serif, like a chess book.
const SERIF = { fontFamily: Platform.select({ ios: 'Georgia', default: 'serif' }) };
const OUTCOME: Record<Outcome, string> = { 'first-try': 'Found first try', solved: 'Found', revealed: 'Shown' };

export default function LessonScreen() {
  const source = getLessonSource();
  const { width } = useWindowDimensions();
  const boardSize = Math.floor((width - 32) / 8) * 8;
  // Until imports know which player you are, start with the side that lost: that game has the lesson.
  const [side, setSide] = React.useState<Side>(source?.game.result === '1-0' ? 'b' : 'w');
  const [step, setStep] = React.useState(0);
  const [outcomes, setOutcomes] = React.useState<Record<number, Outcome>>({});
  const scroll = React.useRef<ScrollView>(null);

  const lesson = React.useMemo(
    () => (source ? buildLesson(source.review, side, source.game.result) : null),
    [source, side]
  );

  React.useEffect(() => scroll.current?.scrollTo({ y: 0, animated: false }), [step]);

  if (!source || !lesson) {
    return (
      <View className="flex-1 items-center justify-center gap-4 p-6">
        <Stack.Screen options={{ title: 'Lesson' }} />
        <Text className="text-center text-muted-foreground">Review a game first, then turn it into a lesson.</Text>
        <Button onPress={() => router.back()}>
          <Text>Back</Text>
        </Button>
      </View>
    );
  }

  const { game, review } = source;
  const tps = lesson.turningPoints;
  const total = tps.length + 2;
  const tp = step >= 1 && step <= tps.length ? tps[step - 1] : undefined;

  function pickSide(s: Side) {
    setSide(s);
    setStep(0);
    setOutcomes({});
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Lesson' }} />
      <ScrollView ref={scroll} contentContainerClassName="gap-4 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-2">
          <Text className="text-xs text-muted-foreground">
            Step {step + 1} of {total}
          </Text>
          <Progress value={((step + 1) / total) * 100} />
        </View>

        {step === 0 && (
          <Story lesson={lesson} evals={review.evals} side={side} names={[game.white, game.black]} onSide={pickSide} />
        )}

        {tp && (
          <Puzzle
            key={`${side}-${tp.ply}`}
            tp={tp}
            side={side}
            before={review.evals[tp.ply - 1]}
            lastMove={review.moves[tp.ply - 2]?.uci}
            boardSize={boardSize}
            outcome={outcomes[tp.ply]}
            onDone={(o) => setOutcomes((r) => ({ ...r, [tp.ply]: o }))}
          />
        )}

        {step === total - 1 && <Takeaway lesson={lesson} outcomes={outcomes} />}

        <View className="flex-row gap-2">
          {step > 0 && (
            <Button variant="outline" className="flex-1" onPress={() => setStep((s) => s - 1)}>
              <Text>Back</Text>
            </Button>
          )}
          {step < total - 1 ? (
            <Button className="flex-1" onPress={() => setStep((s) => s + 1)}>
              <Text>{step === 0 ? (tps.length ? 'Start the lesson' : 'See the takeaway') : tp && !outcomes[tp.ply] ? 'Skip' : 'Next'}</Text>
            </Button>
          ) : (
            <Button className="flex-1" onPress={() => router.back()}>
              <Text>Done</Text>
            </Button>
          )}
        </View>
      </ScrollView>
    </>
  );
}

function Story({
  lesson,
  evals,
  side,
  names,
  onSide,
}: {
  lesson: Lesson;
  evals: PositionEval[];
  side: Side;
  names: [string, string];
  onSide: (s: Side) => void;
}) {
  return (
    <View className="gap-4">
      <View className="flex-row gap-2">
        {(['w', 'b'] as const).map((s, i) => (
          <Button key={s} size="sm" variant={side === s ? 'secondary' : 'ghost'} className="flex-1" onPress={() => onSide(s)}>
            <Text numberOfLines={1}>I was {names[i]}</Text>
          </Button>
        ))}
      </View>
      <View className="gap-1">
        <Text className="text-2xl font-semibold tracking-tight">{lesson.title}</Text>
        <Text className="text-sm text-muted-foreground">{lesson.subtitle}</Text>
      </View>
      <EvalGraph evals={evals} side={side} marks={lesson.turningPoints.filter((t) => t.kind === 'mistake').map((t) => t.ply)} />
      {lesson.chapters.map((c, i) => (
        <Card key={i} className="gap-2 py-4">
          <CardContent className="gap-2 px-4">
            <View className="flex-row items-center justify-between">
              <Text className="font-semibold">
                {PHASE[c.phase]} <Text className="text-sm font-normal text-muted-foreground">· moves {c.fromMove}–{c.toMove}</Text>
              </Text>
              <Badge className="bg-secondary">
                <Text className="text-foreground">{c.symbol}</Text>
              </Badge>
            </View>
            <Text style={SERIF} className="text-base leading-6">{c.text}</Text>
          </CardContent>
        </Card>
      ))}
    </View>
  );
}

/** Your winning chances across the game, with the turning points marked. */
function EvalGraph({ evals, side, marks }: { evals: PositionEval[]; side: Side; marks: number[] }) {
  const [w, setW] = React.useState(0);
  const h = 64;
  const x = (i: number) => (evals.length > 1 ? (i / (evals.length - 1)) * w : 0);
  const y = (i: number) => h - (forSide(evals[i], side) / 100) * h;
  return (
    <View className="gap-1" onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && (
        <Svg width={w} height={h}>
          <Line x1={0} y1={h / 2} x2={w} y2={h / 2} stroke="#a3a3a3" strokeWidth={0.5} />
          <Polyline points={evals.map((_, i) => `${x(i)},${y(i)}`).join(' ')} fill="none" stroke="#7b93b8" strokeWidth={2} />
          {marks.map((p) => (
            <Circle key={p} cx={x(p)} cy={y(p)} r={4} fill="#e24b4a" />
          ))}
        </Svg>
      )}
      <Text className="text-xs text-muted-foreground">Your winning chances, move by move. Red dots: the turning points.</Text>
    </View>
  );
}

function Puzzle({
  tp,
  side,
  before,
  lastMove,
  boardSize,
  outcome,
  onDone,
}: {
  tp: TurningPoint;
  side: Side;
  before: PositionEval;
  lastMove?: string;
  boardSize: number;
  outcome?: Outcome;
  onDone: (o: Outcome) => void;
}) {
  const board = React.useRef<ChessboardRef>(null);
  const [misses, setMisses] = React.useState(0);
  const [message, setMessage] = React.useState<string>();
  const [hint, setHint] = React.useState(false);
  const [resetting, setResetting] = React.useState(false); // a wrong move is on the board until it's taken back
  const solving = !outcome;
  const showHint = React.useCallback(() => board.current?.highlight({ square: tp.answer!.from as Square, color: 'rgba(250, 204, 21, 0.55)' }), [tp]);
  const last = lastMove ? { from: lastMove.slice(0, 2) as Square, to: lastMove.slice(2, 4) as Square } : null;
  const answer = tp.answer!;

  // Coming back to a solved step shows the position after the answer.
  React.useEffect(() => {
    if (outcome) board.current?.resetBoard(answer.fenAfter, { lastMove: { from: answer.from as Square, to: answer.to as Square } });
    else board.current?.resetBoard(tp.fen, { lastMove: last });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    if (hint && solving) showHint();
  }, [hint, solving, showHint]);

  function onMove({ move }: MoveResult) {
    if (!solving || resetting) return;
    const uci = move.from + move.to + (move.promotion ?? '');
    if (uci === answer.uci || acceptsMove(before, uci)) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setMessage(uci === answer.uci ? undefined : `${move.san} works too: it's as strong as ${answer.san}.`);
      onDone(misses === 0 ? 'first-try' : 'solved');
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    const n = misses + 1;
    setMisses(n);
    if (n >= 2) setHint(true);
    setMessage(
      tp.kind === 'mistake' && uci === tp.played.uci
        ? "That's the move from the game. Look for something better."
        : 'Not this one. Try again.'
    );
    setResetting(true);
    setTimeout(() => {
      board.current?.resetBoard(tp.fen, { lastMove: last });
      if (n >= 2 || hint) showHint();
      setResetting(false);
    }, 450);
  }

  function reveal() {
    board.current?.resetBoard(tp.fen, { lastMove: last });
    board.current?.move({ from: answer.from as Square, to: answer.to as Square, promotion: answer.uci[4] as never });
    setMessage(undefined);
    onDone('revealed');
  }

  const moveNo = Math.ceil(tp.ply / 2);
  return (
    <View className="gap-4">
      <View className="gap-1">
        <Text className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {tp.kind === 'mistake' ? `Turning point · move ${moveNo}` : `Your best moment · move ${moveNo}`}
        </Text>
        <Text className="text-2xl font-semibold tracking-tight">
          {tp.kind === 'mistake' ? 'Find the move a pro plays' : 'Find the move you played'}
        </Text>
        <Text className="text-sm text-muted-foreground">
          {side === 'w' ? 'White' : 'Black'} to move · {tp.symbolBefore} before this move
        </Text>
      </View>

      <View className="items-center">
        <Chessboard
          ref={board}
          boardSize={boardSize}
          fen={tp.fen}
          flipped={side === 'b'}
          gestureEnabled={solving && !resetting}
          colors={BOARD}
          durations={{ move: 120 }}
          onMove={onMove}
        />
      </View>

      {message && <Text className="text-center text-sm text-muted-foreground">{message}</Text>}

      {solving ? (
        <View className="gap-2">
          {hint && (
            <Text className="text-center text-sm">
              Hint: move your {answer.piece} on {answer.from}.
            </Text>
          )}
          <View className="flex-row gap-2">
            {!hint && (
              <Button variant="outline" className="flex-1" onPress={() => setHint(true)}>
                <Text>Hint</Text>
              </Button>
            )}
            <Button variant="outline" className="flex-1" onPress={reveal}>
              <Text>Show the answer</Text>
            </Button>
          </View>
        </View>
      ) : (
        <Card className="gap-2 py-4">
          <CardHeader className="px-4">
            <View className="flex-row items-center justify-between">
              <CardTitle>
                {tp.kind === 'mistake' ? `${answer.san} was the move` : `${answer.san}${tp.mark}`}
              </CardTitle>
              <Badge className="bg-secondary">
                <Text className="text-foreground">{OUTCOME[outcome]}</Text>
              </Badge>
            </View>
            {tp.kind === 'mistake' && (
              <CardDescription>
                In the game: {tp.label}
                {tp.mark}, {tp.symbolBefore} → {tp.symbolAfter}
              </CardDescription>
            )}
          </CardHeader>
          <CardContent className="gap-2 px-4">
            <Text style={SERIF} className="text-base leading-6">{tp.note}</Text>
            {tp.line && <Text className="text-sm text-muted-foreground">Engine line: {tp.line}</Text>}
          </CardContent>
        </Card>
      )}
    </View>
  );
}

function Takeaway({ lesson, outcomes }: { lesson: Lesson; outcomes: Record<number, Outcome> }) {
  const t = lesson.takeaway;
  return (
    <View className="gap-4">
      <View className="gap-1">
        <Text className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Your takeaway</Text>
        <Text className="text-2xl font-semibold tracking-tight">{t.heading}</Text>
      </View>
      <Text style={SERIF} className="text-lg leading-7">{t.principle}</Text>
      {t.total > 1 && (
        <Text className="text-sm text-muted-foreground">
          {t.count > 1
            ? `${t.count} of your ${t.total} slips in this game came from this.`
            : `Of your ${t.total} slips in this game, this one cost the most.`}
        </Text>
      )}
      {lesson.turningPoints.length > 0 && (
        <Card className="gap-2 py-4">
          <CardContent className="gap-2 px-4">
            {lesson.turningPoints.map((tp) => (
              <View key={tp.ply} className="flex-row justify-between">
                <Text className="font-medium">
                  {tp.label}
                  {tp.mark}
                </Text>
                <Text className="text-sm text-muted-foreground">{outcomes[tp.ply] ? OUTCOME[outcomes[tp.ply]] : 'Skipped'}</Text>
              </View>
            ))}
          </CardContent>
        </Card>
      )}
    </View>
  );
}
