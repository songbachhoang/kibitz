import { MonthPage } from '@/components/month-pages';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { markSeen, useMonth, type MonthView } from '@/lib/month';
import { startReview, useMyGames, type MyGame, type ReviewRun } from '@/lib/my-games';
import { useOpeningProgress } from '@/lib/store';
import { lessonView } from '@/lib/opening-progress';
import { useLevel } from '@/lib/level';
import { THEME } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { useWeek } from '@/lib/week';
import { getOpening } from '@lib/opening-plans';
import { habitFor } from '@lib/plain';
import { addMonths, isMonth, MIN_GAMES, monthName, monthOf, reportPages, type Month, type ReportPage } from '@lib/report';
import { nobodys } from '@lib/tree';
import * as Haptics from 'expo-haptics';
import { Redirect, router, useLocalSearchParams, type Href } from 'expo-router';
import { Share2, X } from 'lucide-react-native';
import * as React from 'react';
import { ActivityIndicator, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// A month in a few swipes: how it went, what cost you most, your best move, your openings, and what
// to work on. What each page says is in month-pages.tsx; here is moving through them and what each offers.

export default function MonthScreen() {
  const { month } = useLocalSearchParams<{ month: string }>();
  const [current] = React.useState(() => monthOf(Date.now()));
  if (!isMonth(month) || month >= current) return <Redirect href="/" />;
  return <Loaded month={month} last={addMonths(current, -1) === month} />;
}

const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

function Loaded({ month, last }: { month: Month; last: boolean }) {
  const { view, error, retry } = useMonth(month);
  React.useEffect(() => {
    if (view) markSeen(month);
  }, [view, month]);
  if (view) return <Report view={view} last={last} />;
  return (
    <Frame month={month}>
      <View className="flex-1 items-center justify-center gap-4 px-8">
        {error ? (
          <>
            <Text className="text-center text-lg font-extrabold">{error}</Text>
            <Button onPress={retry}>
              <Text>Try again</Text>
            </Button>
          </>
        ) : (
          <>
            <ActivityIndicator size="large" color={THEME.dark.gold} />
            <Text className="text-center text-muted-foreground">Going through your {monthName(month)} games.</Text>
          </>
        )}
      </View>
    </Frame>
  );
}

function Frame({
  month,
  at = 0,
  total = 0,
  onShare,
  children,
}: {
  month: Month;
  at?: number;
  total?: number;
  onShare?: () => void;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top + 8 }}>
      {total > 1 && (
        <View className="flex-row gap-1.5 px-4 pb-2" accessible accessibilityLabel={`Page ${at + 1} of ${total}`}>
          {Array.from({ length: total }, (_, i) => (
            <View key={i} className={cn('h-1.5 flex-1 rounded-full', i <= at ? 'bg-gold' : 'bg-secondary')} />
          ))}
        </View>
      )}
      <View className="flex-row items-center justify-between px-4 pb-2">
        <Text className="text-base font-extrabold">{monthName(month)}</Text>
        <View className="flex-row items-center gap-5">
          {onShare && (
            <Pressable onPress={onShare} hitSlop={12} accessibilityRole="button" accessibilityLabel="Share this page">
              <Icon as={Share2} size={22} className="text-foreground" />
            </Pressable>
          )}
          <Pressable onPress={close} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
            <Icon as={X} size={26} className="text-foreground" />
          </Pressable>
        </View>
      </View>
      {children}
    </View>
  );
}

function Report({ view, last }: { view: MonthView; last: boolean }) {
  const { month } = view.report;
  const { width } = useWindowDimensions();
  const games = useMyGames();
  const here = React.useMemo(() => games.filter((g) => g.side && g.source !== 'matewise' && !nobodys(g) && monthOf(g.endTime) === month), [games, month]);
  const unreviewed = here.filter((g) => !g.reviewed);
  const pages = reportPages(view.report, !!view.best, here.length, last);
  const [asked, setAt] = React.useState(0);
  const at = Math.min(asked, pages.length - 1);
  const scroll = React.useRef<ScrollView>(null);
  const go = (i: number) => {
    Haptics.selectionAsync().catch(() => undefined);
    setAt(i);
    scroll.current?.scrollTo({ x: i * width, animated: true });
  };
  const share = (page: ReportPage) => router.push({ pathname: '/month/[month]/share', params: { month, page } });
  return (
    <Frame month={month} at={at} total={pages.length} onShare={pages[at] === 'cost' && !view.report.cost.ready ? undefined : () => share(pages[at])}>
      <ScrollView
        ref={scroll}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setAt(Math.round(e.nativeEvent.contentOffset.x / width))}
        className="flex-1">
        {pages.map((page, i) => (
          <View key={page} style={{ width }} accessibilityElementsHidden={i !== at} importantForAccessibility={i === at ? 'auto' : 'no-hide-descendants'}>
            <ScrollView contentContainerClassName="px-5 pb-6 pt-3" className="flex-1">
              <MonthPage page={page} view={view} width={width - 40} />
            </ScrollView>
            <Actions
              page={page}
              view={view}
              last={last}
              unreviewed={unreviewed}
              onShare={() => share(page === 'plan' ? 'went' : page)}
              onNext={i < pages.length - 1 ? () => go(i + 1) : undefined}
            />
          </View>
        ))}
      </ScrollView>
    </Frame>
  );
}

type Offer = { label: string; onPress: () => void };

function Actions({
  page,
  view,
  last,
  unreviewed,
  onShare,
  onNext,
}: {
  page: ReportPage;
  view: MonthView;
  last: boolean;
  unreviewed: MyGame[];
  onShare: () => void;
  onNext?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const lesson = useLesson(page === 'openings' ? view.lesson : undefined);
  const start = useStart();
  const { cost } = view.report;
  const open = (label: string, href: Href): Offer => ({ label, onPress: () => router.push(href) });
  let offer: Offer | undefined;
  if (page === 'cost' && cost.ready && cost.top) {
    const m = view.cost;
    if (m)
      offer = open(view.beginner ? 'Let me find it' : 'Find the better move', {
        pathname: '/game/[id]/moments',
        params: { id: m.gameId, at: String(m.ply), fresh: '1' },
      });
    else offer = open('Practise this', cost.top.topic ? `/easy/${habitFor(cost.top.topic).puzzles}` : `/practice/${cost.top.theme}`);
  }
  if (page === 'best') offer = { label: 'Share this move', onPress: onShare };
  if (page === 'openings') offer = lesson;
  if (page === 'plan') offer = { label: 'Start the week', onPress: () => router.dismissTo('/') };
  if (page === 'quiet' && last) offer = start;
  return (
    <View className="gap-2.5 px-5 pt-2" style={{ paddingBottom: Math.max(insets.bottom, 12) }}>
      {page === 'cost' && !cost.ready ? (
        <ReviewSome games={unreviewed.slice(0, MIN_GAMES - cost.reviewed)} />
      ) : (
        offer && (
          <Button onPress={offer.onPress}>
            <Text>{offer.label}</Text>
          </Button>
        )
      )}
      {onNext ? (
        <Button variant={offer || (page === 'cost' && !cost.ready) ? 'secondary' : 'default'} onPress={onNext}>
          <Text>Next</Text>
        </Button>
      ) : page === 'plan' ? (
        <Button variant="secondary" onPress={onShare}>
          <Text>Share my {monthName(view.report.month)}</Text>
        </Button>
      ) : (
        <Button variant="secondary" onPress={close}>
          <Text>Done</Text>
        </Button>
      )}
    </View>
  );
}

/** The lesson on the opening you play, unless you've finished it. */
function useLesson(id: string | undefined): Offer | undefined {
  const progress = useOpeningProgress();
  const level = useLevel();
  const opening = id ? getOpening(id) : undefined;
  if (!opening || !lessonView(opening.id, progress, level).next) return undefined;
  return { label: `Learn the ${opening.name}`, onPress: () => router.push(`/openings/${opening.id}`) };
}

/** After a quiet month: the week's first goal that isn't done. */
function useStart(): Offer | undefined {
  const week = useWeek();
  const goal = week.goals.find((g) => !g.done && week.links[g.kind]);
  return (
    goal && {
      label: `Start small: ${goal.kind === 'theme' || goal.kind === 'easy' ? 'a few puzzles' : goal.title.toLowerCase()}`,
      onPress: () => router.push(week.links[goal.kind]!),
    }
  );
}

/** Reviews enough of the month's games, here, to say what cost you most. */
function ReviewSome({ games }: { games: MyGame[] }) {
  const [now, setNow] = React.useState<{ done: number; of: number }>();
  const [failed, setFailed] = React.useState(false);
  const run = React.useRef<ReviewRun | null>(null);
  const live = React.useRef(true);
  React.useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      run.current?.cancel();
    };
  }, []);
  async function start() {
    const list = games; // the ones asked for: the list gets shorter as they're done
    setFailed(false);
    try {
      for (const [done, g] of list.entries()) {
        if (!live.current) return;
        setNow({ done, of: list.length });
        run.current = startReview(g, () => undefined);
        await run.current.promise;
      }
    } catch {
      if (live.current) setFailed(true);
    }
    if (live.current) setNow(undefined);
  }
  if (now)
    return (
      <Button disabled>
        <ActivityIndicator size="small" color={THEME.dark.background} />
        <Text>
          Reviewing {now.done + 1} of {now.of}
        </Text>
      </Button>
    );
  return (
    <>
      {failed && <Text className="text-center text-sm text-muted-foreground">That stopped halfway. Try again.</Text>}
      <Button onPress={start} disabled={!games.length}>
        <Text>{games.length === 1 ? 'Review one more now' : `Review ${games.length} games now`}</Text>
      </Button>
      <Text className="text-center text-xs text-muted-foreground">About 10 seconds each.</Text>
    </>
  );
}
