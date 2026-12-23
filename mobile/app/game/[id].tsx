import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { useEngineInfo } from '@/engine/native-engine';
import { useLevel } from '@/lib/level';
import { setLessonSource } from '@/lib/lesson-source';
import { MOVE_BADGE } from '@/lib/move-badge';
import { getReview, startReview, useMyGames, type MyGame, type ReviewRun } from '@/lib/my-games';
import { CLASS_LABEL } from '@lib/analysis';
import { beginnerHabit, sanWords } from '@lib/levels';
import { parseGame } from '@lib/pgn';
import type { MoveClass, MoveReview, Review, Side } from '@lib/types';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import Chessboard, { type ChessboardRef } from 'react-native-chessboard';

// One of your games: reviewed on this phone's Stockfish when you open it (once: the review is saved,
// and every position's eval is cached), then your accuracy against theirs, the board, and the lesson.

const BOARD = { white: '#dfe6f2', black: '#7b93b8' };
const OUTCOME = { win: 'Win', loss: 'Loss', draw: 'Draw' };
const FLAGGED: MoveClass[] = ['inaccuracy', 'mistake', 'blunder'];
/** Whether a note names the move ("3.e4", "12…Nf6"): then a separate "Best was" line only repeats it. */
const names = (note: string | undefined, san: string) => !!note && new RegExp(`[.…]${san.replace(/[+=#]/g, '\\$&')}(?![\\w])`).test(note);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

type Run = { done: number; total: number; startedAt: number; finishedAt?: number; error?: string };

export default function GameScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const game = useMyGames().find((g) => g.id === id);
  if (!game) {
    return (
      <View className="flex-1 items-center justify-center gap-4 p-6">
        <Stack.Screen options={{ title: 'Game' }} />
        <Text className="text-center text-muted-foreground">This game isn't on the phone any more.</Text>
        <Button onPress={() => router.back()}>
          <Text>Back</Text>
        </Button>
      </View>
    );
  }
  return <GameView key={game.id} game={game} />;
}

function GameView({ game }: { game: MyGame }) {
  const { width } = useWindowDimensions();
  const boardSize = Math.floor((width - 32) / 8) * 8;
  const parsed = React.useMemo(() => parseGame(game.pgn), [game.pgn]);
  const [review, setReview] = React.useState<Review | undefined>(() => getReview(game.id));
  const [run, setRun] = React.useState<Run | null>(null);
  const [ply, setPly] = React.useState(0);
  const [, tick] = React.useState(0);
  const current = React.useRef<ReviewRun | null>(null);
  const board = React.useRef<ChessboardRef>(null);
  const info = useEngineInfo();
  // Players who are just starting get each move spelled out beside its notation.
  const beginner = useLevel() === 'beginner';
  const side = game.side;
  const running = !!run && !run.finishedAt && !run.error;

  const begin = React.useCallback(() => {
    current.current?.cancel();
    const startedAt = Date.now();
    // Only this run's callbacks may update the screen (a cancelled engine rejects its last search).
    const update = (f: (r: Run) => Run) => setRun((r) => (r && r.startedAt === startedAt ? f(r) : r));
    setRun({ done: 0, total: parsed.fens.length, startedAt });
    const r = startReview(game, (done, total) => update((x) => ({ ...x, done, total })));
    current.current = r;
    r.promise
      .then((rv) => {
        update((x) => ({ ...x, finishedAt: Date.now() }));
        setReview(rv);
        const mine = rv.moves.find((m) => (!side || m.color === side) && (m.cls === 'mistake' || m.cls === 'blunder'));
        setPly(mine?.ply ?? 0);
      })
      .catch((e: Error) => update((x) => ({ ...x, error: e.message })));
  }, [game, parsed, side]);

  // Review on open, once. Leaving stops the engine; positions done so far stay cached. Keyed on the
  // id alone: the game object is rebuilt whenever the list reloads, which mustn't restart a review.
  const beginRef = React.useRef(begin);
  // Layout effects run before the mount effect below, so it still calls the latest begin.
  React.useLayoutEffect(() => {
    beginRef.current = begin;
  });
  React.useEffect(() => {
    if (!getReview(game.id)) beginRef.current();
    return () => current.current?.cancel();
  }, [game.id]);

  React.useEffect(() => {
    if (!running) return;
    const t = setInterval(() => tick((n) => n + 1), 250);
    return () => clearInterval(t);
  }, [running]);

  React.useEffect(() => {
    const move = ply > 0 ? parsed.moves[ply - 1] : undefined;
    board.current?.resetBoard(parsed.fens[ply], { lastMove: move ? { from: move.from, to: move.to } : null });
  }, [ply, parsed, review]);

  const elapsed = run ? (run.finishedAt ?? Date.now()) - run.startedAt : 0;
  const mr = review?.moves[ply - 1];
  const name = (s: Side) => (s === 'w' ? game.white : game.black);
  const opponent = side ? name(side === 'w' ? 'b' : 'w') : undefined;
  const sides: Side[] = side ? [side, side === 'w' ? 'b' : 'w'] : ['w', 'b'];

  return (
    <>
      <Stack.Screen options={{ title: opponent ? `vs ${opponent}` : `${game.white} vs ${game.black}` }} />
      <ScrollView contentContainerClassName="gap-4 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-1">
          <Text className="font-semibold">
            {side ? `You (${side === 'w' ? 'White' : 'Black'}) vs ${opponent}` : `${game.white} vs ${game.black}`}
            {game.outcome ? ` · ${OUTCOME[game.outcome]}` : ''}
          </Text>
          <Text className="text-sm text-muted-foreground">
            {[game.timeClass && game.timeClass[0].toUpperCase() + game.timeClass.slice(1), review?.opening?.name ?? game.opening, `${parsed.moves.length} plies`]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </View>

        {run && running && (
          <Card className="gap-3 py-4">
            <CardContent className="gap-2 px-4">
              <Text className="font-medium">Reviewing on this phone…</Text>
              <Progress value={(run.done / run.total) * 100} />
              <View className="flex-row justify-between">
                <Text className="text-sm text-muted-foreground">
                  {run.done} of {run.total} positions
                </Text>
                <Text className="text-sm tabular-nums text-muted-foreground">{(elapsed / 1000).toFixed(1)} s</Text>
              </View>
              {!info.loaded && <Text className="text-xs text-muted-foreground">Loading {info.name}…</Text>}
            </CardContent>
          </Card>
        )}

        {run?.error && (
          <Card className="gap-3 py-4">
            <CardContent className="gap-3 px-4">
              <Text className="text-sm text-destructive">The review stopped: {run.error}</Text>
              <Button onPress={begin}>
                <Text>Try again</Text>
              </Button>
            </CardContent>
          </Card>
        )}

        {review && !running && (
          <Card className="gap-4 py-4">
            <CardContent className="flex-row gap-3 px-4">
              {sides.map((s) => (
                <View key={s} className="flex-1 gap-0.5 rounded-lg bg-secondary p-3">
                  <Text className="text-sm text-muted-foreground" numberOfLines={1}>
                    {side ? (s === side ? 'You' : name(s)) : name(s)}
                  </Text>
                  <Text className="text-2xl font-semibold tabular-nums">{review.accuracy[s] ?? '–'}%</Text>
                  <Text className="text-xs text-muted-foreground">{plural(count(review.moves, s, 'mistake'), 'mistake')}</Text>
                  <Text className="text-xs text-muted-foreground">{plural(count(review.moves, s, 'blunder'), 'blunder')}</Text>
                </View>
              ))}
            </CardContent>
            <CardContent className="gap-2 px-4">
              <Button
                onPress={() => {
                  setLessonSource(game, review, side);
                  router.push('/lesson');
                }}>
                <Text>Make it a lesson</Text>
              </Button>
              <Button variant="ghost" size="sm" onPress={begin}>
                <Text className="text-muted-foreground">
                  {run?.finishedAt ? `Reviewed in ${(elapsed / 1000).toFixed(1)} s · review again` : 'Review again'}
                </Text>
              </Button>
            </CardContent>
          </Card>
        )}

        <View className="items-center">
          <Chessboard
            ref={board}
            boardSize={boardSize}
            fen={parsed.fens[0]}
            flipped={side === 'b'}
            colors={BOARD}
            durations={{ move: 120 }}
            gestureEnabled={false}
          />
        </View>

        <View className="flex-row items-center gap-2">
          <Button variant="outline" className="flex-1" onPress={() => setPly((p) => Math.max(0, p - 1))} accessibilityLabel="Previous move">
            <Text>Back</Text>
          </Button>
          <Text className="w-24 text-center text-sm tabular-nums text-muted-foreground">
            {ply === 0 ? 'Start' : `${parsed.moves[ply - 1].san} · ${ply}/${parsed.moves.length}`}
          </Text>
          <Button variant="outline" className="flex-1" onPress={() => setPly((p) => Math.min(parsed.moves.length, p + 1))} accessibilityLabel="Next move">
            <Text>Next</Text>
          </Button>
        </View>

        {mr && (
          <Card className="py-4">
            <CardHeader className="gap-1 px-4">
              <View className="flex-row items-center gap-2">
                <CardTitle>
                  {Math.ceil(mr.ply / 2)}
                  {mr.color === 'w' ? '.' : '…'} {mr.san}
                </CardTitle>
                <Badge className={MOVE_BADGE[mr.cls]}>
                  <Text className="text-foreground">{CLASS_LABEL[mr.cls]}</Text>
                </Badge>
                {side && <Text className="ml-auto text-xs text-muted-foreground">{mr.color === side ? 'You' : name(mr.color)}</Text>}
              </View>
              {beginner && <Text className="text-sm text-muted-foreground">{sanWords(mr.san)}</Text>}
              {mr.bestSan && mr.bestSan !== mr.san && FLAGGED.includes(mr.cls) && !names(beginner ? mr.problem : mr.explanation, mr.bestSan) && (
                <Text className="text-sm text-green-700 dark:text-green-400">
                  Best was {mr.bestSan}
                  {beginner ? ` (${sanWords(mr.bestSan)})` : ''}
                </Text>
              )}
              {/* Just starting: the short note (what went wrong) and a habit, instead of the whole line. */}
              {beginner && mr.problem ? (
                <>
                  <CardDescription>{mr.problem}</CardDescription>
                  {mr.theme && mr.color === side && <Text className="text-sm">{beginnerHabit(mr.theme).habit}</Text>}
                </>
              ) : (
                mr.explanation && <CardDescription>{mr.explanation}</CardDescription>
              )}
            </CardHeader>
          </Card>
        )}
      </ScrollView>
    </>
  );
}

const count = (moves: MoveReview[], side: Side, cls: MoveReview['cls']) => moves.filter((m) => m.color === side && m.cls === cls).length;
