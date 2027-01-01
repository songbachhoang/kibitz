import { Bar } from '@/components/bar';
import { EvalGraph } from '@/components/eval-graph';
import { LineNoteCard } from '@/components/line-note-card';
import { MiniBoard } from '@/components/board/mini';
import { CoachSays } from '@/components/coach';
import { AccuracyRing, Footer, GradeBadge, MoveIcon, SectionTitle } from '@/components/game-ui';
import { OUTCOME } from '@/components/puzzle-board';
import { SaveGuest } from '@/components/save-guest';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Panel } from '@/components/ui/raised';
import { Text } from '@/components/ui/text';
import { useEngineInfo } from '@/engine/native-engine';
import { pageUp, SLIDE_MS, stay } from '@/lib/motion';
import { getReview, startReview, useGame, type MyGame, type ReviewRun } from '@/lib/my-games';
import { gamePosition } from '@/lib/positions';
import { noteReview, pickSide, useReplay, type Replay } from '@/lib/replay';
import { cn } from '@/lib/utils';
import { variantName } from '@lib/chess960';
import { clockOf, countPace, paceStory, unusedStory } from '@lib/clock';
import { plainLabel, story, swing, type Moment } from '@lib/moments';
import { yourOpening } from '@lib/opening-lesson';
import { getOpeningLesson } from '@lib/opening-lessons';
import { moveLabel } from '@lib/opening-trainer';
import { parseGame } from '@lib/pgn';
import { nobodys } from '@lib/tree';
import type { Review, Side } from '@lib/types';
import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams, type Href } from 'expo-router';
import { BookOpen, ChevronRight, ListOrdered, Shapes, Share2, TriangleAlert } from 'lucide-react-native';
import * as React from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Chessboard, { type ChessboardRef } from '@/components/chess-board';

// A game's review, opened on what mattered: how it went, and the two to four moments to replay
// (moments.tsx). The first time, it's made here on the phone's Stockfish; the review is saved and every
// position's eval cached. All the moves are one tap away (moves.tsx).

const RESULT = { won: 'You won', lost: 'You lost', drew: 'You drew', unfinished: 'Unfinished game' };
const COLOR: Record<Side, string> = { w: 'White', b: 'Black' };

type Run = { done: number; total: number; startedAt: number; finishedAt?: number; error?: string };

export default function GameScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const game = useGame(id);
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
  return <GameReview key={game.id} game={game} />;
}

function GameReview({ game }: { game: MyGame }) {
  const parsed = React.useMemo(() => parseGame(game.pgn), [game.pgn]);
  const [review, setReview] = React.useState<Review | undefined>(() => getReview(game.id));
  const [run, setRun] = React.useState<Run | null>(() => (getReview(game.id) ? null : { done: 0, total: parsed.fens.length, startedAt: 0 }));
  const current = React.useRef<ReviewRun | null>(null);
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
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      })
      .catch((e: Error) => update((x) => ({ ...x, error: e.message })));
  }, [game, parsed]);

  // Review on open, once. Leaving stops the engine; positions done so far stay cached. Keyed on the
  // id alone: the game object is rebuilt whenever the list reloads, which mustn't restart a review.
  const beginRef = React.useRef(begin);
  // Layout effects run before the mount effect below, so it still calls the latest begin.
  React.useLayoutEffect(() => {
    beginRef.current = begin;
  });
  React.useEffect(() => {
    // The engine takes every core it can get, so it starts once the screen has slid in.
    const wait = getReview(game.id) ? undefined : setTimeout(() => beginRef.current(), SLIDE_MS);
    return () => {
      clearTimeout(wait);
      current.current?.cancel();
    };
  }, [game.id]);

  const replay = useReplay(game, review);
  React.useEffect(() => {
    if (replay && !running) noteReview(replay);
  }, [replay, running]);

  const opponent = game.side ? (game.side === 'w' ? game.black : game.white) : undefined;
  return (
    <>
      <Stack.Screen
        options={{
          title: opponent ? `vs ${opponent}` : `${game.white} vs ${game.black}`,
          headerRight: replay && !running ? () => <ShareButton id={game.id} /> : undefined,
        }}
      />
      {run && (running || (run.error && !replay)) ? (
        <Animated.View key="making" exiting={stay} className="flex-1 bg-background">
          <Reviewing run={run} fens={parsed.fens} flipped={game.side === 'b'} onRetry={begin} />
        </Animated.View>
      ) : replay ? (
        // Comes up over the board it was made on; straight there if it was made before.
        <Animated.View key="made" entering={run ? pageUp : undefined} className="flex-1 bg-background">
          <Summary replay={replay} fresh={!!run} failed={run?.error} onAgain={begin} />
        </Animated.View>
      ) : null}
    </>
  );
}

function ShareButton({ id }: { id: string }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/game/[id]/share', params: { id } })}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel="Share"
      className="px-2">
      <Icon as={Share2} size={22} className="text-foreground" />
    </Pressable>
  );
}

/** The review being made: the game runs through on the board as Stockfish gets to each position. */
function Reviewing({ run, fens, flipped, onRetry }: { run: Run; fens: string[]; flipped: boolean; onRetry: () => void }) {
  const { width } = useWindowDimensions();
  const size = Math.floor(Math.min(width - 16, 640) / 8) * 8;
  const board = React.useRef<ChessboardRef>(null);
  const info = useEngineInfo();
  const at = Math.max(0, Math.min(run.done, fens.length) - 1);
  React.useEffect(() => {
    board.current?.resetBoard(fens[at]);
  }, [fens, at]);
  const part = run.total ? run.done / run.total : 0;
  return (
    <ScrollView contentContainerClassName="gap-5 pb-12 pt-2" contentInsetAdjustmentBehavior="automatic">
      <View className="items-center">
        <Chessboard ref={board} boardSize={size} fen={fens[0]} flipped={flipped} gestureEnabled={false} />
      </View>
      <View className="gap-5 px-4">
        <CoachSays>
          <Text className="leading-6">
            {run.error
              ? `I had to stop: ${run.error}`
              : !info.loaded
                ? 'Setting up the board…'
                : part < 0.35
                  ? 'Going through your game, move by move.'
                  : part < 0.75
                    ? 'Looking for the moments that mattered.'
                    : 'Almost there. Writing it down.'}
          </Text>
        </CoachSays>
        {run.error ? (
          <Button onPress={onRetry}>
            <Text>Try again</Text>
          </Button>
        ) : (
          <View className="flex-row items-center gap-3">
            <Bar value={part} height={14} className="flex-1" label={`${run.done} of ${run.total} positions`} />
            <Text className="min-w-11 text-right text-[15px] font-extrabold tabular-nums text-muted-foreground">{Math.round(part * 100)}%</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

function Summary({ replay, fresh, failed, onAgain }: { replay: Replay; fresh: boolean; failed?: string; onAgain: () => void }) {
  const { game, review, side, lesson, moments, tried, beginner } = replay;
  const other: Side = side === 'w' ? 'b' : 'w';
  const names = { w: game.white, b: game.black };
  const next = moments.find((m) => !tried[m.ply]);
  const toFix = moments.filter((m) => m.kind === 'mistake').length;
  const moveNo = (m: Moment) => m.fen.split(' ')[5];
  const open = (m: Moment, fresh?: boolean) =>
    router.push({ pathname: '/game/[id]/moments', params: { id: game.id, at: String(m.ply), ...(fresh && { fresh: '1' }) } });
  const moves = Math.ceil(review.moves.length / 2);
  const nobody = nobodys(game); // neither side is you
  const pace = React.useMemo(() => {
    const clock = nobody ? undefined : clockOf(game.pgn, review.moves.length);
    const slips = review.moves.filter((m) => m.color === side && (m.cls === 'mistake' || m.cls === 'blunder')).map((m) => m.ply - 1);
    return clock && (paceStory(countPace(clock, slips)) ?? (lesson.result === 'lost' ? unusedStory(clock, slips) : undefined));
  }, [game, review, side, nobody, lesson.result]);
  const facts = [
    game.timeClass && game.timeClass[0].toUpperCase() + game.timeClass.slice(1),
    review.opening?.name ?? game.opening ?? variantName(game),
    moves === 1 ? '1 move' : `${moves} moves`,
    game.from,
    game.help,
  ];

  return (
    <>
      <ScrollView contentContainerClassName="gap-4 px-4 pb-8 pt-1" contentInsetAdjustmentBehavior="automatic">
        {!game.side && (
          <View className="flex-row gap-2">
            {(['w', 'b'] as const).map((s) => (
              <Button key={s} size="sm" variant={side === s ? 'secondary' : 'ghost'} className="flex-1" onPress={() => pickSide(game.id, s)}>
                <Text numberOfLines={1}>{nobody ? `${names[s]}’s side` : `I was ${names[s]}`}</Text>
              </Button>
            ))}
          </View>
        )}

        <Panel tone={lesson.result === 'won' ? 'primary' : lesson.result === 'lost' ? 'red' : 'card'} className="flex-row items-center gap-4">
          <MiniBoard {...gamePosition({ ...game, side })!} size={104} />
          <View className="flex-1 gap-1">
            <Text className="text-[26px] font-black leading-[30px] tracking-tight" accessibilityRole="header">
              {lesson.result === 'unfinished'
                ? RESULT.unfinished
                : nobody
                  ? RESULT[lesson.result].replace('You', () => names[side])
                  : `${RESULT[lesson.result]} as ${COLOR[side]}`}
            </Text>
            <Text className="text-[13px] font-semibold leading-[18px] text-foreground/70" numberOfLines={3}>
              {facts.filter(Boolean).join(' · ')}
            </Text>
          </View>
        </Panel>

        {!nobody && <LineNoteCard replay={replay} />}

        <CoachSays>
          {/* The word joiner keeps "25…Nb5" on one line. */}
          <Text className="leading-6">{story(review, lesson, moments, nobody ? names[side] : undefined, beginner).replaceAll('…', '…\u2060')}</Text>
          {pace && <Text className="text-[15px] leading-[21px] text-muted-foreground">{pace}</Text>}
        </CoachSays>

        <Panel className="gap-4">
          <View className="flex-row">
            {[side, other].map((s, i) => (
              <View key={s} className={cn('flex-1 items-center gap-2', i > 0 && 'border-l border-border')}>
                <AccuracyRing value={review.accuracy[s] ?? 0} size={72} stroke={7} fills={fresh} />
                <Text className="px-3 text-center font-extrabold" numberOfLines={1}>
                  {s === side && !nobody ? 'You' : names[s]}
                </Text>
              </View>
            ))}
          </View>
          <Text className="-mt-2 text-center text-[13px] text-muted-foreground">Accuracy</Text>
          <EvalGraph
            evals={review.evals}
            side={side}
            marks={moments}
            who={nobody ? names[side] : undefined}
            onMark={(ply) =>
              open(
                moments.find((m) => m.ply === ply)!,
                !!tried[ply]
              )
            }
          />
        </Panel>

        {moments.length > 0 ? (
          <>
            <SectionTitle>{toFix ? 'The moments that mattered' : nobody ? 'The best moments' : 'Your best moments'}</SectionTitle>
            <Card className="gap-0 overflow-hidden py-0">
              {moments.map((m, i) => (
                <MomentRow key={m.ply} moment={m} beginner={beginner} grade={tried[m.ply]} first={i === 0} onPress={() => open(m)} />
              ))}
            </Card>
          </>
        ) : (
          <Card className="gap-1 px-4 py-4">
            <Text className="text-lg font-black">{lesson.takeaway.theme === 'clean' ? 'A clean game' : 'Nothing big to fix'}</Text>
            <Text className="leading-6 text-muted-foreground">
              {lesson.takeaway.theme === 'clean'
                ? 'No mistakes worth replaying. Play the next one the same way.'
                : 'Only small slips, and none changed the game. They’re marked in All moves.'}
            </Text>
          </Card>
        )}
        <Button variant="secondary" onPress={() => router.push({ pathname: '/game/[id]/moves', params: { id: game.id } })}>
          <Icon as={ListOrdered} size={20} className="text-foreground" />
          <Text>All moves</Text>
        </Button>

        {!nobody && <LineNoteCard replay={replay} below />}

        <SaveGuest id={game.id} />

        <GoDeeper game={game} lesson={lesson} beginner={beginner} />

        <Button variant="ghost" size="sm" onPress={onAgain}>
          <Text className="text-muted-foreground">Review again</Text>
        </Button>
        {failed && <Text className="text-center text-sm text-destructive">That review stopped: {failed}. This is the one from before.</Text>}
      </ScrollView>
      {moments.length > 0 && (
        <Footer>
          <Button className="flex-1" onPress={() => (next ? open(next) : open(moments[0], true))}>
            <Text>
              {!next
                ? toFix === 1
                  ? 'Replay your mistake'
                  : toFix
                    ? `Replay your ${toFix} mistakes`
                    : 'Replay them again'
                : next === moments[0]
                  ? `Start with move ${moveNo(next)}`
                  : `Go on with move ${moveNo(next)}`}
            </Text>
          </Button>
        </Footer>
      )}
    </>
  );
}

/** One moment: your move and what it did to the game. The better move stays unsaid until you've tried. */
function MomentRow({
  moment: m,
  beginner,
  grade,
  first,
  onPress,
}: {
  moment: Moment;
  beginner: boolean;
  grade?: Replay['tried'][number];
  first: boolean;
  onPress: () => void;
}) {
  const label = beginner ? plainLabel(m) : m.label;
  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => undefined);
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${swing(m)}${grade ? `, ${OUTCOME[grade]}` : ''}`}
      className={cn('flex-row items-center gap-3 px-4 py-3 active:bg-secondary', !first && 'border-t border-border')}>
      <View>
        <MiniBoard fen={m.fen} flipped={m.fen.split(' ')[1] === 'b'} squares={[m.played.uci.slice(0, 2), m.played.uci.slice(2, 4)]} size={68} />
        <View className="absolute -bottom-1.5 -right-1.5 rounded-full border-[3px] border-card">
          <MoveIcon cls={m.cls} size={24} />
        </View>
      </View>
      <View className="flex-1 gap-0.5 pl-1">
        <Text className="text-[17px] font-extrabold leading-[22px]">{label}</Text>
        <Text className="text-[13px] leading-[18px] text-muted-foreground">{swing(m)}</Text>
      </View>
      {grade ? <GradeBadge grade={grade}>{OUTCOME[grade]}</GradeBadge> : <Icon as={ChevronRight} size={20} className="text-muted-foreground" />}
    </Pressable>
  );
}

/** What this game leads to elsewhere in the app: the trap in it, its opening, its pawn structure. */
function GoDeeper({ game, lesson, beginner }: { game: MyGame; lesson: Replay['lesson']; beginner: boolean }) {
  const { opening, structure } = lesson.plans;
  const rows: { key: string; icon: typeof BookOpen; title: string; detail: string; href: Href }[] = [];
  if (lesson.trap) rows.push({ key: 'trap', icon: TriangleAlert, title: lesson.trap.name, detail: lesson.trap.text, href: `/traps/${lesson.trap.id}` });
  if (opening) {
    // The reply this game met, when you were on the lesson's side and the lesson has it.
    const learned = getOpeningLesson(opening.id);
    const met = learned && lesson.side === learned.side ? yourOpening(learned, [{ ...game, side: lesson.side }]).branches[0] : undefined;
    const detail =
      learned && met?.branch
        ? `${met.left ? `You left the lesson with ${met.left.label}. ` : ''}See what to play after ${moveLabel(learned.learn.length, met.branch.moves[0][0])}.`
        : learned && lesson.side !== learned.side
          ? `Learn it from ${COLOR[learned.side]}’s side, to know what you’re facing.`
          : `Learn it move by move. ${opening.idea}`;
    rows.push({
      key: 'opening',
      icon: BookOpen,
      title: `Lesson: ${opening.name}`,
      detail,
      href: met?.branch ? `/openings/learn/${opening.id}?step=${encodeURIComponent(`branch:${met.branch.id}`)}` : `/openings/${opening.id}`,
    });
  }
  // Pawn structures are for players past the basics.
  if (structure && !beginner)
    rows.push({
      key: 'structure',
      icon: Shapes,
      title: structure.name,
      detail: `The pawn structure from move ${structure.fromMove}, and the plans for it.`,
      href: `/structures/${structure.id}`,
    });
  if (!rows.length) return null;
  return (
    <>
      <SectionTitle>From this game</SectionTitle>
      <Card className="gap-0 overflow-hidden py-0">
        {rows.map((r, i) => (
          <Pressable
            key={r.key}
            onPress={() => router.push(r.href)}
            accessibilityRole="button"
            className={cn('flex-row items-center gap-3 px-4 py-3 active:bg-secondary', i > 0 && 'border-t border-border')}>
            <View className="size-9 items-center justify-center rounded-xl bg-secondary">
              <Icon as={r.icon} size={18} className="text-foreground" />
            </View>
            <View className="flex-1">
              <Text className="font-bold">{r.title}</Text>
              <Text className="text-xs leading-4 text-muted-foreground" numberOfLines={3}>
                {r.detail}
              </Text>
            </View>
            <Icon as={ChevronRight} size={20} className="text-muted-foreground" />
          </Pressable>
        ))}
      </Card>
    </>
  );
}
