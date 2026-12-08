import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { createNativeEngine, useEngineInfo } from '@/engine/native-engine';
import { SAMPLE_GAMES } from '@/lib/sample-game';
import { useDeck } from '@/lib/store';
import { deckStatus } from '@lib/srs';
import { CLASS_LABEL, reviewGame } from '@lib/analysis';
import { parseGame } from '@lib/pgn';
import type { MoveReview, Review } from '@lib/types';
import type { Engine } from '@lib/uci';
import { setLessonSource } from '@/lib/lesson-source';
import { router, Stack } from 'expo-router';
import * as React from 'react';
import { Platform, ScrollView, useWindowDimensions, View } from 'react-native';
import Chessboard, { type ChessboardRef } from 'react-native-chessboard';

// Week 1 of the native plan: prove Stockfish (WASM in a hidden WebView) and the Skia board on real
// phones. Gate: an 85-ply game reviewed at depth 14 in under 30 s.
const DEPTH = 14;
const RECHECK_DEPTH = 18; // second pass on the moves that matter
const GATE_MS = 30_000;
const BOARD = { white: '#dfe6f2', black: '#7b93b8' };

type Run = { done: number; total: number; startedAt: number; finishedAt?: number; review?: Review; error?: string };

const BADGE: Record<MoveReview['cls'], string> = {
  book: 'bg-secondary',
  brilliant: 'bg-sky-100 dark:bg-sky-950',
  great: 'bg-blue-100 dark:bg-blue-950',
  best: 'bg-green-100 dark:bg-green-950',
  excellent: 'bg-green-100 dark:bg-green-950',
  good: 'bg-secondary',
  inaccuracy: 'bg-amber-100 dark:bg-amber-950',
  mistake: 'bg-orange-100 dark:bg-orange-950',
  blunder: 'bg-red-100 dark:bg-red-950',
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export default function EngineCheck() {
  const { width } = useWindowDimensions();
  const boardSize = Math.floor((width - 32) / 8) * 8;
  const [meta, setMeta] = React.useState(SAMPLE_GAMES[0]);
  const game = React.useMemo(() => parseGame(meta.pgn), [meta]);
  const [run, setRun] = React.useState<Run | null>(null);
  const due = deckStatus(useDeck(), Date.now()).due.length;
  const [ply, setPly] = React.useState(0);
  const [, tick] = React.useState(0);
  const engine = React.useRef<Engine | null>(null);
  const board = React.useRef<ChessboardRef>(null);
  const info = useEngineInfo();

  React.useEffect(() => () => engine.current?.terminate(), []);

  // Elapsed time while the review runs.
  React.useEffect(() => {
    if (!run || run.finishedAt || run.error) return;
    const t = setInterval(() => tick((n) => n + 1), 250);
    return () => clearInterval(t);
  }, [run]);

  // Show the game position for this ply (also after a review, which may land on the same ply).
  const finishedAt = run?.finishedAt;
  React.useEffect(() => {
    const move = ply > 0 ? game.moves[ply - 1] : undefined;
    board.current?.resetBoard(game.fens[ply], { lastMove: move ? { from: move.from, to: move.to } : null });
  }, [ply, game, finishedAt]);

  function start() {
    engine.current?.terminate();
    const e = createNativeEngine(2);
    engine.current = e;
    const startedAt = Date.now();
    // Only this run's callbacks may update the screen (a stopped engine rejects its last search).
    const update = (f: (r: Run) => Run) => setRun((r) => (r && r.startedAt === startedAt ? f(r) : r));
    setRun({ done: 0, total: game.fens.length, startedAt });
    reviewGame(meta.pgn, e, DEPTH, (done, total) => update((r) => ({ ...r, done, total })), {
      recheckDepth: RECHECK_DEPTH,
    })
      .then((review) => {
        update((r) => ({ ...r, review, finishedAt: Date.now() }));
        const firstBad = review.moves.find((m) => m.cls === 'mistake' || m.cls === 'blunder');
        setPly(firstBad?.ply ?? 0);
      })
      .catch((err: Error) => update((r) => ({ ...r, error: err.message })))
      .finally(() => {
        e.terminate();
        if (engine.current === e) engine.current = null;
      });
  }

  function pick(g: (typeof SAMPLE_GAMES)[number]) {
    if (running) return;
    setMeta(g);
    setRun(null);
    setPly(0);
  }

  const elapsed = run ? (run.finishedAt ?? Date.now()) - run.startedAt : 0;
  const running = !!run && !run.finishedAt && !run.error;
  const review = run?.review;
  const mr = review?.moves[ply - 1];
  const count = (side: 'w' | 'b', cls: MoveReview['cls'][]) =>
    review?.moves.filter((m) => m.color === side && cls.includes(m.cls)).length ?? 0;

  return (
    <>
      <Stack.Screen options={{ title: 'Engine check' }} />
      <ScrollView contentContainerClassName="gap-4 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <Button variant="secondary" onPress={() => router.push('/train')}>
          <Text>{due ? `Training · ${due} to review` : 'Training'}</Text>
        </Button>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
          {SAMPLE_GAMES.map((g) => (
            <Button key={g.id} size="sm" variant={g.id === meta.id ? 'secondary' : 'ghost'} onPress={() => pick(g)}>
              <Text>{g.id === SAMPLE_GAMES[0].id ? `${g.white} vs ${g.black}` : g.opening}</Text>
            </Button>
          ))}
        </ScrollView>
        <Card>
          <CardHeader>
            <CardTitle>
              {meta.white} vs {meta.black}
            </CardTitle>
            <CardDescription>
              {meta.timeClass === 'blitz' ? 'Blitz · ' : ''}{game.moves.length} plies · {info.name} at depth {DEPTH}
            </CardDescription>
            <CardDescription>
              {info.loaded ? `Engine loaded in ${((info.loadMs ?? 0) / 1000).toFixed(1)} s` : 'Loading the engine…'}
              {info.fellBack ? ` · full network failed (${info.fellBack}), using lite` : ''}
            </CardDescription>
          </CardHeader>
          <CardContent className="gap-3">
            {run && (
              <>
                <Progress value={(run.done / run.total) * 100} />
                <View className="flex-row justify-between">
                  <Text className="text-sm text-muted-foreground">
                    {run.done} of {run.total} positions
                  </Text>
                  <Text className="text-sm font-medium tabular-nums">{(elapsed / 1000).toFixed(1)} s</Text>
                </View>
              </>
            )}
            {run?.error && <Text className="text-sm text-destructive">The engine stopped: {run.error}</Text>}
            <Button onPress={start} disabled={running}>
              <Text>{running ? 'Reviewing…' : review ? 'Run again' : 'Review this game'}</Text>
            </Button>
          </CardContent>
        </Card>

        {review && run?.finishedAt && (
          <Card>
            <CardHeader>
              <View className="flex-row items-center justify-between">
                <CardTitle>{(elapsed / 1000).toFixed(1)} s</CardTitle>
                <Badge className={elapsed < GATE_MS ? BADGE.best : BADGE.blunder}>
                  <Text className="text-foreground">{elapsed < GATE_MS ? 'Under 30 s' : 'Over 30 s'}</Text>
                </Badge>
              </View>
              {review.opening && (
                <CardDescription>
                  {review.opening.eco} {review.opening.name} · {review.bookPlies} book plies
                </CardDescription>
              )}
              <CardDescription>
                {game.fens.length} positions at depth {DEPTH} + {run.total - game.fens.length} rechecked at {RECHECK_DEPTH} · {info.name} · {Platform.OS} {String(Platform.Version)}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-row gap-3">
              {(['w', 'b'] as const).map((side) => (
                <View key={side} className="flex-1 gap-0.5 rounded-lg bg-secondary p-3">
                  <Text className="text-sm text-muted-foreground">{side === 'w' ? meta.white : meta.black}</Text>
                  <Text className="text-2xl font-semibold tabular-nums">{review.accuracy[side] ?? '–'}%</Text>
                  <Text className="text-xs text-muted-foreground">
                    {plural(count(side, ['mistake']), 'mistake')} · {plural(count(side, ['blunder']), 'blunder')}
                  </Text>
                  <Text className="text-xs text-muted-foreground">
                    {count(side, ['brilliant'])} brilliant · {count(side, ['great'])} great
                  </Text>
                </View>
              ))}
            </CardContent>
            <CardContent>
              <Button
                onPress={() => {
                  setLessonSource(meta, review);
                  router.push('/lesson');
                }}>
                <Text>Make it a lesson</Text>
              </Button>
            </CardContent>
          </Card>
        )}

        <View className="items-center">
          <Chessboard
            ref={board}
            boardSize={boardSize}
            key={meta.id}
            fen={game.fens[0]}
            colors={BOARD}
            durations={{ move: 120 }}
          />
        </View>

        <View className="flex-row items-center gap-2">
          <Button variant="outline" className="flex-1" onPress={() => setPly((p) => Math.max(0, p - 1))}>
            <Text>Back</Text>
          </Button>
          <Text className="w-24 text-center text-sm tabular-nums text-muted-foreground">
            {ply === 0 ? 'Start' : `${game.moves[ply - 1].san} · ${ply}/${game.moves.length}`}
          </Text>
          <Button variant="outline" className="flex-1" onPress={() => setPly((p) => Math.min(game.moves.length, p + 1))}>
            <Text>Next</Text>
          </Button>
        </View>

        {mr && (
          <Card>
            <CardContent className="gap-1">
              <View className="flex-row items-center gap-2">
                <Text className="font-semibold">
                  {Math.ceil(mr.ply / 2)}
                  {mr.color === 'w' ? '.' : '…'} {mr.san}
                </Text>
                <Badge className={BADGE[mr.cls]}>
                  <Text className="text-foreground">{CLASS_LABEL[mr.cls]}</Text>
                </Badge>
              </View>
              {mr.bestSan && mr.bestSan !== mr.san && <Text className="text-sm text-green-700 dark:text-green-400">Best was {mr.bestSan}</Text>}
              {mr.explanation && <Text className="text-sm text-muted-foreground">{mr.explanation}</Text>}
            </CardContent>
          </Card>
        )}
        <Text className="text-center text-xs text-muted-foreground">Drag a piece to check the board's feel. Back/Next resets it.</Text>
      </ScrollView>
    </>
  );
}
