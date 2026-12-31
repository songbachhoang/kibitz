import { BoardCard, GameCard, lastAccuracies } from '@/components/game-cards';
import { RestoreLink } from '@/components/backup';
import { AccuracyBars, IconButton, ScreenHeader, StreakPill, Tile } from '@/components/game-ui';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Bar } from '@/components/bar';
import type { PieceCode } from '@/components/board/geometry';
import { MiniBoard } from '@/components/board/mini';
import { DoneMark, type Position } from '@/components/list';
import { Panel, Raised } from '@/components/ui/raised';
import { Text } from '@/components/ui/text';
import { UsernameForm } from '@/components/username-form';
import { WeekCard } from '@/components/week-card';
import { useRecent, type Recent } from '@/lib/activity';
import { usePath } from '@/lib/basics-progress';
import { APP_NAME } from '@/lib/brand';
import { useLevel } from '@/lib/level';
import { useLinesWork } from '@/lib/lines';
import { THEME_SIZE } from '@/lib/lists';
import { useMonthCard } from '@/lib/month';
import { hasUsername, updateAccount, useAccount, useMyGames } from '@/lib/my-games';
import { SAMPLE_REVIEW } from '@/lib/sample-game';
import { askForReminders, declineReminders } from '@/lib/notifications';
import { useBasics, useDeck, useEndgames, useGames, useOpeningProgress, usePractice, useTraps } from '@/lib/store';
import { lessonView } from '@/lib/opening-progress';
import { useUnfinished } from '@/lib/play';
import { easyPosition, endgamePosition, openingPosition, playPosition, stepByKey, stepPosition, taskPosition, themePosition, trapPosition } from '@/lib/positions';
import { useStreak } from '@/lib/streak';
import { TONE } from '@/lib/theme';
import { useToday } from '@/lib/today-plan';
import { cn } from '@/lib/utils';
import { getBot } from '@lib/bots';
import { conceptFor, CONCEPTS } from '@lib/concepts';
import { EASY_SETS, easyPuzzles, isEasySet, type EasySet } from '@lib/easy-sets';
import { ENDGAMES, getEndgame } from '@lib/endgames';
import { THEMES } from '@lib/lesson';
import { LEVELS } from '@lib/levels';
import { getOpening, OPENINGS } from '@lib/opening-plans';
import { yourExits } from '@lib/opening-trainer';
import { findPattern } from '@lib/pattern';
import { moveNumber, toMove } from '@lib/play';
import { deckStatus } from '@lib/srs';
import type { Theme } from '@lib/positional';
import { monthName, teaser } from '@lib/report';
import type { TodayTask } from '@lib/today';
import { getTrap, TRAPS } from '@lib/traps';
import { router, type Href } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Flame, Settings } from 'lucide-react-native';
import * as React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

// Home: Today's 3 first, then the rest of Matewise. Your latest games, what keeps costing you, what
// you were in the middle of, every school, and how you're doing. Each level fills it differently.

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export default function Home() {
  const account = useAccount();
  if (!hasUsername(account)) {
    if (!account.noAccount) return <FirstRun />;
  }
  return <Today />;
}

function greeting(now = new Date()) {
  const h = now.getHours();
  return h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

function Today() {
  useLinesWork(4000, true); // so the move to fix is found without going to look for it
  const account = useAccount();
  const level = useLevel();
  const deck = useDeck();
  const mine = hasUsername(account);
  return (
    <ScrollView contentContainerClassName="gap-6 px-4 pb-12" contentInsetAdjustmentBehavior="automatic">
      <View>
        <ScreenHeader
          title={greeting()}
          subtitle={LEVELS[level].name}
          right={
            <>
              <StreakPill onPress={() => router.push('/you')} />
              <IconButton onPress={() => router.push('/settings')} accessibilityLabel="Settings">
                <Icon as={Settings} size={18} className="text-foreground" />
              </IconButton>
            </>
          }
        />
        <View className="gap-4">
          <MonthCard />
          <TodayCard />
          <WeekCard />
        </View>
      </View>
      {deck.length > 0 && account.reminders === undefined && <ReminderPrompt />}
      {level === 'beginner' && <PathCard />}
      {level === 'club' && <Exits />}
      <LatestGames />
      {!mine && <AddGames />}
      {level !== 'beginner' && <Pattern />}
      <PickUp />
      <Schools beginner={level === 'beginner'} />
      <Progress />
    </ScrollView>
  );
}

function Section({ title, more, onMore, children }: { title: string; more?: string; onMore?: () => void; children: React.ReactNode }) {
  return (
    <View className="gap-2.5">
      <View className="flex-row items-baseline justify-between">
        <Text className="text-[19px] font-black tracking-tight" accessibilityRole="header">
          {title}
        </Text>
        {more && onMore ? (
          <Pressable onPress={onMore} hitSlop={8} accessibilityRole="button">
            <Text className="text-sm font-extrabold text-primary">{more} ›</Text>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

/** A row of cards that scrolls sideways, bleeding to the screen edges. */
function Carousel({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-4" contentContainerClassName="gap-2.5 px-4 pb-1">
      {children}
    </ScrollView>
  );
}

const tap = (go: () => void) => () => {
  Haptics.selectionAsync().catch(() => undefined);
  go();
};

// ---------------------------------------------------------------------------------------------- Today

/** The first week of a month: the report on the last one, until you've opened it. */
function MonthCard() {
  const view = useMonthCard(Date.now()); // eslint-disable-line react-hooks/purity
  if (!view) return null;
  const { month } = view.report;
  return (
    <Panel tone="gold" className="gap-3">
      <View className="gap-0.5">
        <Text className="text-[13px] font-extrabold text-gold">Ready to open</Text>
        <Text className="text-2xl font-black">Your {monthName(month)}</Text>
        <Text className="text-sm">{teaser(view.report, view.best)}</Text>
      </View>
      <Button variant="gold" onPress={() => router.push(`/month/${month}`)}>
        <Text>See my month</Text>
      </Button>
    </Panel>
  );
}

const TASK_CTA: Record<string, string> = {
  due: 'Replay them',
  review: 'Review the game',
  lesson: 'Replay the moments',
  theme: 'Start the puzzles',
  easy: 'Start the puzzles',
  step: 'Start the lesson',
  endgame: 'Play it',
  exit: 'Find the move',
  linefix: 'Fix it',
  lines: 'Practise them',
  opening: 'Start the lesson',
};
const kindOf = (t: TodayTask) => t.id.split(':')[0];

/** Today's 3: the next one large with its board, the others under it. */
function TodayCard() {
  const { tasks, done, next } = useToday();
  const at = useTaskPosition();
  const complete = tasks.length > 0 && done === tasks.length;
  const minutes = tasks.filter((t) => !t.done).reduce((n, t) => n + t.minutes, 0);
  if (!tasks.length) {
    return (
      <Panel className="gap-3">
        <CardTitle>Nothing waiting today</CardTitle>
        <CardDescription>Every game is reviewed and every school is done. Puzzles by theme never run out.</CardDescription>
        <Button onPress={() => router.push('/train')}>
          <Text>Train</Text>
        </Button>
      </Panel>
    );
  }
  const rest = tasks.filter((t) => t.id !== next?.id);
  return (
    <Panel tone={complete ? 'gold' : 'primary'} className="gap-3.5">
      <View className="flex-row items-center justify-between">
        <Text className="text-[22px] font-black tracking-tight" accessibilityRole="header">
          {complete ? 'Day complete' : "Today's 3"}
        </Text>
        <View className="flex-row items-center gap-2.5">
          {!complete && <Text className="text-[13px] font-bold text-foreground/70">{minutes} min left</Text>}
          <TaskDots done={done} total={tasks.length} />
        </View>
      </View>
      {next && (
        <View className="gap-3.5">
          <Pressable
            onPress={tap(() => router.push(next.href as Href))}
            accessibilityRole="button"
            accessibilityLabel={`Next: ${next.title}, about ${plural(next.minutes, 'minute')}`}
            className="flex-row items-center gap-3.5 active:opacity-80">
            <MiniBoard {...at(next)} size={116} radius={12} />
            <View className="flex-1 gap-1">
              <Text className="text-[13px] font-extrabold" style={{ color: TONE[next.tone] }}>
                {done ? 'Next' : 'Start with this'}
              </Text>
              <Text className="text-[19px] font-black leading-6" numberOfLines={4}>
                {next.title}
              </Text>
            </View>
          </Pressable>
          <Button onPress={() => router.push(next.href as Href)}>
            <Text>{next.check.kind === 'due' && next.check.count === 1 ? 'Replay it' : (TASK_CTA[kindOf(next)] ?? 'Start')}</Text>
          </Button>
        </View>
      )}
      <View>
        {rest.map((t, i) => (
          <Pressable
            key={t.id}
            onPress={tap(() => router.push(t.href as Href))}
            accessibilityRole="button"
            accessibilityState={{ checked: t.done }}
            accessibilityLabel={`${t.title}${t.done ? ', done' : `, about ${plural(t.minutes, 'minute')}`}`}
            className={cn('flex-row items-center gap-3 border-white/10 py-2.5 active:opacity-70', (i > 0 || next) && 'border-t')}>
            <View>
              <MiniBoard {...at(t)} size={44} radius={7} style={t.done ? { opacity: 0.55 } : undefined} />
              {t.done && <DoneMark size={20} />}
            </View>
            <Text className={cn('flex-1 text-[15px] font-bold leading-5', t.done && 'text-foreground/60')} numberOfLines={2}>
              {t.title}
            </Text>
            {!t.done && <Text className="text-[13px] font-bold text-foreground/60">{t.minutes} min</Text>}
          </Pressable>
        ))}
      </View>
      {complete && (
        <Button variant="gold" onPress={() => router.push('/train')}>
          <Text>Keep training</Text>
        </Button>
      )}
    </Panel>
  );
}

/** One dot for each of the day's tasks, gold once it's done. */
function TaskDots({ done, total }: { done: number; total: number }) {
  return (
    <View className="flex-row gap-1.5" accessible accessibilityLabel={`${done} of ${total} done`}>
      {Array.from({ length: total }, (_, i) => (
        <View key={i} className={cn('size-3 rounded-full', i < done ? 'bg-gold' : 'bg-white/20')} />
      ))}
    </View>
  );
}

/** What the board shows for each task. */
function useTaskPosition() {
  const games = useMyGames();
  const lessons = useGames();
  const deck = useDeck();
  const practice = usePractice();
  const basics = useBasics();
  return React.useMemo(() => {
    const [due] = deckStatus(deck, Date.now()).due;
    const exits = yourExits(lessons).groups;
    const solved = (key: string) => {
      const [kind, id] = key.split(':');
      return kind === 'theme' ? practice[id as Theme]?.solved : basics.puzzles[id as EasySet]?.solved;
    };
    return (t: TodayTask) => taskPosition(t, { games, due: due?.puzzle, solved, exits });
  }, [games, lessons, deck, practice, basics]);
}

// ----------------------------------------------------------------------------------- Level sections

/** Beginners: where you are on the Start here path. */
function PathCard() {
  const path = usePath();
  if (path.finished || !path.next) return null;
  return (
    <Raised onPress={() => router.push('/basics')} className="flex-row items-center gap-3.5 rounded-3xl bg-card p-4">
      <MiniBoard {...(stepPosition(stepByKey(path.next.item.key)) ?? openingPosition('italian')!)} size={76} radius={10} />
      <View className="flex-1 gap-1">
        <Text className="text-[13px] font-extrabold" style={{ color: TONE.teal }}>
          Your path · {path.done} of {path.total}
        </Text>
        <Text className="text-[17px] font-black leading-[22px]" numberOfLines={2}>
          {path.next.unit.unit.title}
        </Text>
        <Bar value={path.done / path.total} color={TONE.teal} className="mt-1.5" />
      </View>
    </Raised>
  );
}

/** Club: the places your games leave the opening book. */
function Exits() {
  const lessons = useGames();
  const groups = React.useMemo(() => yourExits(lessons).groups.slice(0, 6), [lessons]);
  if (!groups.length) return null;
  return (
    <Section title="Where you leave the book" more="Trainer" onMore={() => router.push('/drill')}>
      <Carousel>
        {groups.map((g) => (
          <BoardCard
            key={g.key}
            position={{ fen: g.exit.fen, flipped: g.exit.fen.split(' ')[1] === 'b' }}
            title={`${g.opening ?? 'Your games'}`}
            detail={`Move ${Math.floor(g.exit.ply / 2) + 1} · ${plural(g.games.length, 'game')}`}
            onPress={() => router.push(`/drill/exit/${g.key}`)}
          />
        ))}
      </Carousel>
    </Section>
  );
}

// ----------------------------------------------------------------------------------------- Games

function LatestGames() {
  const games = useMyGames();
  if (!games.length) return null;
  return (
    <Section title="Latest games" more="All games" onMore={() => router.push('/games')}>
      <Carousel>
        {games.slice(0, 8).map((g) => (
          <GameCard key={g.id} game={g} />
        ))}
      </Carousel>
    </Section>
  );
}

function AddGames() {
  const games = useMyGames(); // with bot games already there, the Games tab shows those, not the form
  return (
    <Card className="gap-3 px-4 py-4">
      <View className="gap-1">
        <CardTitle>Play online already?</CardTitle>
        <CardDescription>Add your Chess.com or Lichess username. Matewise reviews every game and turns your mistakes into lessons.</CardDescription>
      </View>
      <Button variant="outline" onPress={() => router.push(games.length ? '/settings' : '/games')}>
        <Text>Add my games</Text>
      </Button>
    </Card>
  );
}

// --------------------------------------------------------------------------------------- Pattern

function Pattern() {
  const lessons = useGames();
  const account = useAccount();
  const pattern = findPattern(lessons);
  if (!pattern.ready) {
    if (!hasUsername(account)) return null;
    return (
      <Section title="Your pattern">
        <Card className="px-4 py-4">
          <CardDescription>Open the review of {plural(pattern.need, 'more game')} and Matewise shows what keeps costing you.</CardDescription>
        </Card>
      </Section>
    );
  }
  if (!pattern.theme) return null;
  const theme = THEMES[pattern.theme];
  return (
    <Section title="Your pattern">
      <Panel className="flex-row gap-3 rounded-3xl p-4">
        <MiniBoard {...themePosition(pattern.theme)!} size={76} radius={10} />
        <View className="flex-1 gap-1">
          <Text className="text-[13px] font-extrabold" style={{ color: TONE.orange }}>
            Cost you in {pattern.games} of {pattern.of} games
          </Text>
          <Text className="text-lg font-black">{theme.noun}</Text>
          <Text className="text-sm text-muted-foreground">{theme.principle}</Text>
          <View className="mt-2 flex-row gap-2">
            <Button size="sm" variant="secondary" className="flex-1" onPress={() => router.push(`/concepts/${conceptFor(pattern.theme!).id}`)}>
              <Text>Read</Text>
            </Button>
            <Button size="sm" className="flex-1" onPress={() => router.push(`/practice/${pattern.theme}`)}>
              <Text>Practise</Text>
            </Button>
          </View>
        </View>
      </Panel>
    </Section>
  );
}

// --------------------------------------------------------------------------------------- Pick up

type PickUpCard = { key: string; position?: Position; title: string; detail: string; progress?: number; href: Href };

function PickUp() {
  const recent = useRecent();
  const unfinished = useUnfinished();
  const practice = usePractice();
  const basics = useBasics();
  const endgames = useEndgames();
  const traps = useTraps();
  const openings = useOpeningProgress();
  const level = useLevel();
  const playing = unfinished.slice(0, 3).map((g): PickUpCard => ({
    key: g.id,
    position: playPosition(g),
    title: `vs ${getBot(g.bot)!.name}`,
    detail: `Move ${moveNumber(g)}${toMove(g) === g.side ? ', your turn' : ''}`,
    href: { pathname: '/play/[id]', params: { id: g.id } },
  }));
  const lessons = recent
    .map((r: Recent): PickUpCard | undefined => {
      const key = `${r.kind}:${r.id}`;
      switch (r.kind) {
        case 'theme': {
          const t = THEMES[r.id as Theme];
          const solved = practice[r.id as Theme]?.solved.length ?? 0;
          if (!t || solved >= THEME_SIZE) return undefined;
          return {
            key,
            position: themePosition(r.id as Theme, practice[r.id as Theme]?.solved),
            title: t.topic,
            detail: `${solved} of ${THEME_SIZE} puzzles`,
            progress: solved / THEME_SIZE,
            href: `/practice/${r.id}`,
          };
        }
        case 'easy': {
          if (!isEasySet(r.id)) return undefined;
          const total = easyPuzzles(r.id).length;
          const solved = basics.puzzles[r.id]?.solved.length ?? 0;
          if (solved >= total) return undefined;
          return {
            key,
            position: easyPosition(r.id, basics.puzzles[r.id]?.solved),
            title: EASY_SETS[r.id].title,
            detail: `${solved} of ${total} puzzles`,
            progress: solved / total,
            href: `/easy/${r.id}`,
          };
        }
        case 'endgame': {
          const e = getEndgame(r.id);
          const s = endgames[r.id];
          if (!e || s?.doneAt) return undefined;
          return {
            key,
            position: endgamePosition(e),
            title: e.title,
            detail: s?.tries ? `Endgame · ${s.tries} ${s.tries === 1 ? 'try' : 'tries'}` : 'Endgame',
            href: `/endgames/${r.id}`,
          };
        }
        case 'trap': {
          const t = getTrap(r.id);
          if (!t || traps[r.id]?.found) return undefined;
          return { key, position: trapPosition(t), title: t.name, detail: `Trap · ${t.opening}`, href: `/traps/${r.id}` };
        }
        case 'opening': {
          const o = getOpening(r.id);
          const { steps, done, next } = lessonView(r.id, openings, level);
          if (!o || !next) return undefined;
          return {
            key,
            position: openingPosition(r.id),
            title: o.name,
            detail: done ? `Next: ${next.title}` : 'Opening lesson',
            progress: done / steps.length,
            href: `/openings/${r.id}`,
          };
        }
        case 'drill': {
          const o = getOpening(r.id);
          if (!o) return undefined;
          return { key, position: openingPosition(r.id), title: o.name, detail: 'Opening lines', href: `/drill/${r.id}` };
        }
      }
    })
    .filter((c): c is PickUpCard => !!c);
  const cards = [...playing, ...lessons].slice(0, 6);
  if (!cards.length) return null;
  return (
    <Section title="Pick up where you left off">
      <Carousel>
        {cards.map(({ key, href, ...c }) => (
          <BoardCard key={key} {...c} onPress={() => router.push(href)} />
        ))}
      </Carousel>
    </Section>
  );
}

// --------------------------------------------------------------------------------------- Schools

function Schools({ beginner }: { beginner: boolean }) {
  const practice = usePractice();
  const traps = useTraps();
  const endgames = useEndgames();
  const path = usePath();
  const solved = Object.values(practice).reduce((n, t) => n + (t?.solved.length ?? 0), 0);
  const items = {
    tactics: {
      title: 'Tactics',
      detail: solved ? `${solved} solved` : `${Object.keys(THEMES).length} themes`,
      href: '/train',
      piece: 'wn',
      color: TONE.green,
    },
    openings: { title: 'Openings', detail: `${OPENINGS.length} lessons`, href: '/openings', piece: 'wp', color: TONE.tan },
    endgames: {
      title: 'Endgames',
      detail: `${ENDGAMES.filter((e) => endgames[e.id]?.doneAt).length} of ${ENDGAMES.length} won`,
      href: '/endgames',
      piece: 'wk',
      color: TONE.violet,
    },
    traps: { title: 'Traps', detail: `${TRAPS.filter((t) => traps[t.id]?.found).length} of ${TRAPS.length}`, href: '/traps', piece: 'bq', color: '#ff4d57' },
    concepts: { title: 'Concepts', detail: `${CONCEPTS.length} ideas`, href: '/concepts', piece: 'wb', color: TONE.blue },
    basics: { title: 'Start here', detail: `${path.done} of ${path.total}`, href: '/basics', piece: 'wr', color: TONE.teal },
  } satisfies Record<string, { title: string; detail: string; href: Href; piece: PieceCode; color: string }>;
  const order: (keyof typeof items)[] = beginner
    ? ['basics', 'tactics', 'endgames', 'traps', 'openings', 'concepts']
    : ['tactics', 'openings', 'endgames', 'traps', 'concepts', 'basics'];
  const rows = [order.slice(0, 3), order.slice(3, 6)];
  return (
    <Section title="Everything in Matewise" more="Train" onMore={() => router.push('/train')}>
      {rows.map((row) => (
        <View key={row.join()} className="flex-row gap-2.5">
          {row.map((k) => {
            const it = items[k];
            return (
              <Tile
                key={k}
                title={it.title}
                detail={it.detail}
                color={it.color}
                piece={it.piece}
                onPress={() => router.push(it.href)}
              />
            );
          })}
        </View>
      ))}
    </Section>
  );
}

// -------------------------------------------------------------------------------------- Progress

function Progress() {
  const games = useMyGames();
  const streak = useStreak();
  const accuracies = lastAccuracies(games);
  if (!accuracies.length && !streak.count) return null;
  const half = accuracies.length >> 1;
  const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const trend = accuracies.length >= 4 ? Math.round(avg(accuracies.slice(half)) - avg(accuracies.slice(0, half))) : 0;
  return (
    <Section title="Your progress" more="You" onMore={() => router.push('/you')}>
      <Raised onPress={() => router.push('/you')} className="gap-3 rounded-3xl bg-card p-4">
        {accuracies.length > 0 && (
          <>
            <Text className="text-xs font-bold text-muted-foreground">
              Accuracy, last {plural(accuracies.length, 'game')}
              {trend ? ` · ${trend > 0 ? 'up' : 'down'} ${Math.abs(trend)} ${Math.abs(trend) === 1 ? 'point' : 'points'}` : ''}
            </Text>
            <AccuracyBars values={accuracies} />
          </>
        )}
        <View className="flex-row justify-between">
          {streak.week.map((d) => (
            <View key={d.day} className="items-center gap-1">
              <View className={cn('size-8 items-center justify-center rounded-full', d.active ? 'bg-gold' : 'bg-secondary')}>
                {d.active ? <Flame size={14} color="#2b1d00" fill="#2b1d00" /> : null}
              </View>
              <Text className="text-[11px] font-bold text-muted-foreground">{d.label}</Text>
            </View>
          ))}
        </View>
      </Raised>
    </Section>
  );
}

// ------------------------------------------------------------------------------------ First run

/** One question: your username. The rating in your games sets the level. */
function FirstRun() {
  return (
    <ScrollView contentContainerClassName="gap-5 p-4 pb-12" contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled">
      <ScreenHeader title={APP_NAME} />
      <View className="gap-1">
        <Text className="text-2xl font-black tracking-tight">Where do you play?</Text>
        <Text className="text-muted-foreground">Matewise reviews your games for free, and your rating sets where the lessons start.</Text>
      </View>
      <UsernameForm submitLabel="Show my games" onSaved={() => undefined} />
      <Button variant="outline" onPress={() => updateAccount({ noAccount: true })}>
        <Text>I don't have an account yet</Text>
      </Button>
      <Button variant="link" className="self-center px-0" onPress={() => router.push(SAMPLE_REVIEW)}>
        <Text>Try a sample game</Text>
      </Button>
      <RestoreLink />
    </ScrollView>
  );
}

/** Asked once, after the first replayed mistakes went into the deck: the moment a reminder means something. */
function ReminderPrompt() {
  const deck = useDeck();
  return (
    <Card className="gap-3 py-4">
      <CardHeader className="px-4">
        <CardTitle>Get a nudge when they're due?</CardTitle>
        <CardDescription>
          {plural(deck.length, 'mistake')} from your games will come back for review. We can remind you on the morning they're due, and when new games are
          ready.
        </CardDescription>
      </CardHeader>
      <View className="flex-row gap-2 px-4">
        <Button size="sm" className="flex-1" onPress={() => askForReminders(deck).catch(() => undefined)}>
          <Text>Remind me</Text>
        </Button>
        <Button size="sm" variant="ghost" className="flex-1" onPress={declineReminders}>
          <Text>Not now</Text>
        </Button>
      </View>
    </Card>
  );
}
