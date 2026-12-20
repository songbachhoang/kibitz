import { AccuracyRing, MoveIcon } from '@/components/game-ui';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { useEngineInfo } from '@/engine/native-engine';
import { useLevel } from '@/lib/level';
import { setLessonSource } from '@/lib/lesson-source';
import { MOVE_COLOR } from '@/lib/move-badge';
import { getReview, startReview, useMyGames, type MyGame, type ReviewRun } from '@/lib/my-games';
import { BOARD_COLORS } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { CLASS_LABEL, winPct } from '@lib/analysis';
import { beginnerHabit, sanWords } from '@lib/levels';
import { parseGame } from '@lib/pgn';
import type { MoveClass, MoveReview, PositionEval, Review, Side } from '@lib/types';
import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Zap } from 'lucide-react-native';
import * as React from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Chessboard, { type ChessboardRef } from 'react-native-chessboard';

// One of your games: reviewed on this phone's Stockfish when you open it (once: the review is saved,
// and every position's eval is cached), then your accuracy against theirs, the board, and the lesson.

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
  const boardSize = Math.floor((width - 32 - 20) / 8) * 8; // room for the eval bar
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
  const bottom: Side = side ?? 'w';
  const top: Side = bottom === 'w' ? 'b' : 'w';
  const total = parsed.moves.length;
  // Key moments: your inaccuracies, mistakes and blunders (both sides' when it isn't your game).
  const moments = review ? review.moves.filter((m) => FLAGGED.includes(m.cls) && (!side || m.color === side)).map((m) => m.ply) : [];
  const nextMoment = moments.find((p) => p > ply) ?? moments[0];
  const go = (p: number) => {
    const to = Math.max(0, Math.min(total, p));
    if (to !== ply) Haptics.selectionAsync().catch(() => undefined);
    setPly(to);
  };

  return (
    <>
      <Stack.Screen options={{ title: opponent ? `vs ${opponent}` : `${game.white} vs ${game.black}` }} />
      <ScrollView contentContainerClassName="gap-3 px-4 pb-12 pt-1" contentInsetAdjustmentBehavior="automatic">
        <Text className="text-center text-sm font-semibold text-muted-foreground" numberOfLines={1}>
          {[game.outcome ? OUTCOME[game.outcome] : undefined, game.timeClass && game.timeClass[0].toUpperCase() + game.timeClass.slice(1), review?.opening?.name ?? game.opening]
            .filter(Boolean)
            .join(' · ')}
        </Text>

        <PlayerBar name={name(top)} you={false} color={top} accuracy={review && !running ? review.accuracy[top] : undefined} />
        <View className="flex-row gap-2">
          <EvalBar height={boardSize} share={review ? forBottom(review.evals[ply], bottom) : 50} />
          <View className="overflow-hidden rounded-xl">
            <Chessboard
              ref={board}
              boardSize={boardSize}
              fen={parsed.fens[0]}
              flipped={side === 'b'}
              colors={BOARD_COLORS}
              durations={{ move: 140 }}
              gestureEnabled={false}
            />
          </View>
        </View>
        <PlayerBar name={name(bottom)} you={!!side} color={bottom} accuracy={review && !running ? review.accuracy[bottom] : undefined} />

        {review && <MoveStrip moves={review.moves} ply={ply} onPick={go} />}

        <View className="flex-row items-center gap-2">
          <Button variant="secondary" size="icon" onPress={() => go(0)} accessibilityLabel="Start">
            <Icon as={ChevronsLeft} size={22} className="text-foreground" />
          </Button>
          <Button variant="secondary" className="flex-1" onPress={() => go(ply - 1)} accessibilityLabel="Previous move">
            <Icon as={ChevronLeft} size={26} className="text-foreground" />
          </Button>
          <Button variant="secondary" className="flex-1" onPress={() => go(ply + 1)} accessibilityLabel="Next move">
            <Icon as={ChevronRight} size={26} className="text-foreground" />
          </Button>
          {moments.length > 0 && nextMoment !== undefined ? (
            <Button variant="gold" size="icon" onPress={() => go(nextMoment)} accessibilityLabel="Next key moment">
              <Icon as={Zap} size={22} className="text-[#2b1d00]" />
            </Button>
          ) : (
            <Button variant="secondary" size="icon" onPress={() => go(total)} accessibilityLabel="End">
              <Icon as={ChevronsRight} size={22} className="text-foreground" />
            </Button>
          )}
        </View>
        <Text className="text-center text-xs font-semibold tabular-nums text-muted-foreground">
          {ply === 0 ? 'Start position' : `Move ${Math.ceil(ply / 2)} · ${ply} of ${total}`}
          {moments.length ? ` · ${plural(moments.length, 'key moment')}` : ''}
        </Text>

        {run && running && (
          <Card className="gap-3 px-4 py-4">
            <View className="flex-row items-center justify-between">
              <Text className="font-extrabold">Reviewing on this phone…</Text>
              <Text className="font-black tabular-nums text-primary">{Math.round((run.done / run.total) * 100)}%</Text>
            </View>
            <Progress value={(run.done / run.total) * 100} />
            <Text className="text-xs tabular-nums text-muted-foreground">
              {run.done} of {run.total} positions · {(elapsed / 1000).toFixed(1)} s{!info.loaded ? ` · loading ${info.name}…` : ''}
            </Text>
          </Card>
        )}

        {run?.error && (
          <Card className="gap-3 px-4 py-4">
            <Text className="text-sm text-destructive">The review stopped: {run.error}</Text>
            <Button onPress={begin}>
              <Text>Try again</Text>
            </Button>
          </Card>
        )}

        {mr && (
          <Card className="gap-2 px-4 py-4" style={{ borderLeftWidth: 4, borderLeftColor: MOVE_COLOR[mr.cls] }}>
            <View className="flex-row items-center gap-3">
              <MoveIcon cls={mr.cls} size={34} />
              <View className="flex-1">
                <Text className="text-lg font-black">
                  {Math.ceil(mr.ply / 2)}
                  {mr.color === 'w' ? '.' : '…'} {mr.san}
                </Text>
                <Text style={{ color: MOVE_COLOR[mr.cls] }} className="text-sm font-extrabold">
                  {CLASS_LABEL[mr.cls]}
                  {side ? <Text className="text-sm font-semibold text-muted-foreground">{mr.color === side ? ' · you' : ` · ${name(mr.color)}`}</Text> : null}
                </Text>
              </View>
            </View>
            {beginner && <Text className="text-sm text-muted-foreground">{sanWords(mr.san)}</Text>}
            {/* Just starting: the short note (what went wrong) and a habit, instead of the whole line. */}
            {beginner && mr.problem ? (
              <>
                <Text className="leading-6">{mr.problem}</Text>
                {mr.theme && mr.color === side && <Text className="text-sm font-semibold text-gold">{beginnerHabit(mr.theme).habit}</Text>}
              </>
            ) : (
              mr.explanation && <Text className="leading-6">{mr.explanation}</Text>
            )}
            {mr.bestSan && mr.bestSan !== mr.san && FLAGGED.includes(mr.cls) && !names(beginner ? mr.problem : mr.explanation, mr.bestSan) && (
              <Text className="text-sm font-bold text-primary">
                Best was {mr.bestSan}
                {beginner ? ` (${sanWords(mr.bestSan)})` : ''}
              </Text>
            )}
          </Card>
        )}

        {review && !running && (
          <Card className="gap-4 px-4 py-4">
            <View className="flex-row gap-3">
              {(side ? ([side, side === 'w' ? 'b' : 'w'] as Side[]) : (['w', 'b'] as Side[])).map((s) => (
                <View key={s} className="flex-1 items-center gap-2 rounded-2xl bg-secondary p-3">
                  <Text className="text-sm font-bold text-muted-foreground" numberOfLines={1}>
                    {side && s === side ? 'You' : name(s)}
                  </Text>
                  <AccuracyRing value={review.accuracy[s] ?? 0} size={64} stroke={6} />
                  <View className="flex-row gap-3">
                    {(['blunder', 'mistake', 'inaccuracy'] as const).map((c) => (
                      <View key={c} className="items-center gap-0.5">
                        <MoveIcon cls={c} size={20} />
                        <Text className="text-xs font-black tabular-nums">{count(review.moves, s, c)}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              ))}
            </View>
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
          </Card>
        )}
      </ScrollView>
    </>
  );
}

/** Win share of the side at the bottom of the board, 0–100. */
const forBottom = (e: PositionEval | undefined, bottom: Side) => (e ? (bottom === 'w' ? winPct(e) : 100 - winPct(e)) : 50);

function PlayerBar({ name, you, color, accuracy }: { name: string; you: boolean; color: Side; accuracy?: number | null }) {
  return (
    <View className="flex-row items-center gap-2.5">
      <View className={cn('size-8 items-center justify-center rounded-lg', color === 'w' ? 'bg-[#e8edf7]' : 'bg-[#0b1020] border border-border')}>
        <Text className={cn('text-xs font-black', color === 'w' ? 'text-[#0b1020]' : 'text-foreground')}>{color === 'w' ? 'W' : 'B'}</Text>
      </View>
      <Text className="flex-1 font-extrabold" numberOfLines={1}>
        {you ? `You · ${name}` : name}
      </Text>
      {accuracy != null && (
        <View className="rounded-full bg-secondary px-2.5 py-1">
          <Text className="text-xs font-black tabular-nums">{accuracy}%</Text>
        </View>
      )}
    </View>
  );
}

/** Who's better, as a bar beside the board: the bottom side's share fills from below. */
function EvalBar({ height, share }: { height: number; share: number }) {
  const fill = useSharedValue(share);
  React.useEffect(() => {
    fill.value = withTiming(share, { duration: 260 });
  }, [share, fill]);
  const style = useAnimatedStyle(() => ({ height: `${fill.value}%` }));
  return (
    <View style={{ height }} className="w-3 justify-end overflow-hidden rounded-full bg-[#0b1020]" accessibilityLabel={`Your side's chances ${Math.round(share)}%`}>
      <Animated.View style={style} className="w-full rounded-full bg-[#e8edf7]" />
    </View>
  );
}

/** Every move as a chip, its label's icon on the notable ones; the current one is lit and kept in view. */
function MoveStrip({ moves, ply, onPick }: { moves: MoveReview[]; ply: number; onPick: (ply: number) => void }) {
  const scroll = React.useRef<ScrollView>(null);
  const xs = React.useRef<number[]>([]);
  const { width } = useWindowDimensions();
  const center = React.useCallback((x: number, animated: boolean) => scroll.current?.scrollTo({ x: Math.max(0, x - width / 2 + 40), animated }), [width]);
  React.useEffect(() => {
    const x = xs.current[ply - 1];
    if (x !== undefined) center(x, true);
  }, [ply, center]);
  return (
    <ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-1.5 py-1">
      {moves.map((m) => {
        const marked = m.cls !== 'good' && m.cls !== 'excellent' && m.cls !== 'best' && m.cls !== 'book';
        const on = m.ply === ply;
        return (
          <Pressable
            key={m.ply}
            onLayout={(e) => {
              xs.current[m.ply - 1] = e.nativeEvent.layout.x;
              // The review can open on a key moment before the chips are laid out: centre it once they are.
              if (m.ply === ply) center(e.nativeEvent.layout.x, false);
            }}
            onPress={() => onPick(m.ply)}
            accessibilityRole="button"
            accessibilityLabel={`${Math.ceil(m.ply / 2)}${m.color === 'w' ? '.' : '…'} ${m.san}, ${CLASS_LABEL[m.cls]}`}
            className={cn('h-9 flex-row items-center gap-1.5 rounded-xl px-2.5', on ? 'bg-foreground' : 'bg-card')}>
            {m.color === 'w' && <Text className={cn('text-xs font-bold', on ? 'text-background' : 'text-muted-foreground')}>{Math.ceil(m.ply / 2)}.</Text>}
            <Text className={cn('font-extrabold', on ? 'text-background' : 'text-foreground')}>{m.san}</Text>
            {marked && <MoveIcon cls={m.cls} size={16} />}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const count = (moves: MoveReview[], side: Side, cls: MoveReview['cls']) => moves.filter((m) => m.color === side && m.cls === cls).length;
