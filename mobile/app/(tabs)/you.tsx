import { lastAccuracies } from '@/components/game-cards';
import { AccuracyBars, AccuracyRing, IconButton, ScreenHeader, SectionTitle } from '@/components/game-ui';
import { PatternCard } from '@/components/pattern-card';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Panel } from '@/components/ui/raised';
import { Text } from '@/components/ui/text';
import { useLevel } from '@/lib/level';
import { useMonths } from '@/lib/month';
import { useMyGames } from '@/lib/my-games';
import { useBasics, useDeck, useGames, usePractice } from '@/lib/store';
import { useStreak } from '@/lib/streak';
import { THEME } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { LEVELS } from '@lib/levels';
import { monthName } from '@lib/report';
import { router } from 'expo-router';
import { CalendarDays, ChevronRight, Flame, Info, Settings } from 'lucide-react-native';
import * as React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

// You: the streak, how your games are going, what keeps costing you, and the app's settings.

const night = THEME.dark;

export default function YouScreen() {
  const streak = useStreak();
  const games = useMyGames();
  const lessons = useGames();
  const deck = useDeck();
  const practice = usePractice();
  const basics = useBasics();
  const level = useLevel();
  const months = useMonths(Date.now()); // eslint-disable-line react-hooks/purity
  const [allMonths, setAllMonths] = React.useState(false);

  // Your accuracy in reviewed games, oldest first, the last ten.
  const accuracies = lastAccuracies(games);
  const average = accuracies.length ? Math.round(accuracies.reduce((a, b) => a + b, 0) / accuracies.length) : null;
  const reviewed = games.filter((g) => g.summary).length;
  const replayed = lessons.reduce((n, g) => n + Object.keys(g.tried ?? {}).length, 0);
  const solved = Object.values(practice).reduce((n, t) => n + (t?.solved.length ?? 0), 0);
  const lessonsDone = Object.keys(basics.lessons).length + Object.values(basics.puzzles).reduce((n, t) => n + (t?.solved.length ?? 0), 0);
  const trained = solved + lessonsDone;

  return (
    <ScrollView contentContainerClassName="gap-4 px-4 pb-12" contentInsetAdjustmentBehavior="automatic">
      <ScreenHeader
        title="You"
        subtitle={`${LEVELS[level].name} level`}
        right={
          <IconButton onPress={() => router.push('/settings')} accessibilityLabel="Settings">
            <Icon as={Settings} size={18} className="text-foreground" />
          </IconButton>
        }
      />

      {/* The streak, and this week at a glance. */}
      <Panel tone="gold" className="gap-4 p-5">
        <View className="flex-row items-center gap-4">
          <Flame size={52} color={night.gold} fill={streak.today ? night.gold : 'transparent'} />
          <View className="flex-1">
            <Text className="text-[28px] font-black leading-[33px] tracking-tight text-gold">{streak.count ? `${streak.count} ${streak.count === 1 ? 'day' : 'days'} in a row` : 'Start a streak'}</Text>
            <Text className="text-[15px] leading-5 text-foreground/70">
              {streak.today
                ? 'Today counts. See you tomorrow.'
                : streak.count
                  ? 'Review a game or train today to keep it.'
                  : 'Review a game or train today.'}
            </Text>
          </View>
        </View>
        <View className="flex-row justify-between">
          {streak.week.map((d) => (
            <View key={d.day} className="items-center gap-1.5">
              <View className={cn('size-9 items-center justify-center rounded-full', d.active ? 'bg-gold' : 'bg-secondary')}>
                {d.active ? <Flame size={16} color="#2b1d00" fill="#2b1d00" /> : null}
              </View>
              <Text className="text-xs font-bold text-muted-foreground">{d.label}</Text>
            </View>
          ))}
        </View>
      </Panel>

      <View className="flex-row gap-3">
        <Stat value={reviewed} label={reviewed === 1 ? 'game reviewed' : 'games reviewed'} />
        <Stat value={replayed} label={replayed === 1 ? 'mistake replayed' : 'mistakes replayed'} />
        <Stat value={trained} label={trained === 1 ? 'puzzle or task' : 'puzzles and tasks'} />
      </View>

      {average != null && (
        <Card className="gap-4 px-4 py-4">
          <View className="flex-row items-center gap-4">
            <AccuracyRing value={average} size={64} stroke={6} />
            <View className="flex-1">
              <Text className="text-lg font-bold">{accuracies.length === 1 ? 'Accuracy' : 'Average accuracy'}</Text>
              <Text className="text-sm text-muted-foreground">
                {accuracies.length === 1 ? 'Your last reviewed game' : `Your last ${accuracies.length} reviewed games, oldest on the left`}. Counted the way
                Lichess does, so one bad blunder costs a lot.
              </Text>
            </View>
          </View>
          {accuracies.length > 1 && <AccuracyBars values={accuracies} />}
        </Card>
      )}

      <PatternCard />

      {months.length > 0 && (
        <>
          <SectionTitle>Your months</SectionTitle>
          <Card className="gap-0 py-1">
            {(allMonths ? months : months.slice(0, 3)).map((m, i) => (
              <React.Fragment key={m}>
                {i > 0 && <View className="mx-4 h-px bg-border" />}
                <Row label={monthName(m)} detail={m.slice(0, 4)} onPress={() => router.push(`/month/${m}`)} icon={CalendarDays} />
              </React.Fragment>
            ))}
            {!allMonths && months.length > 3 && (
              <>
                <View className="mx-4 h-px bg-border" />
                <Pressable onPress={() => setAllMonths(true)} accessibilityRole="button" className="items-center py-3 active:opacity-60">
                  <Text className="text-sm font-extrabold text-primary">All {months.length} months</Text>
                </Pressable>
              </>
            )}
          </Card>
        </>
      )}

      <SectionTitle>More</SectionTitle>
      <Card className="gap-0 py-1">
        <Row label="Settings" detail="Level, usernames, reminders, backup" onPress={() => router.push('/settings')} icon={Settings} />
        <View className="mx-4 h-px bg-border" />
        <Row label="About Matewise" detail="Stockfish, licence and source" onPress={() => router.push('/about')} icon={Info} />
      </Card>
      {deck.length > 0 && <Text className="text-center text-xs text-muted-foreground">{deck.length} moments from your games are in your review deck.</Text>}
    </ScrollView>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View className="flex-1 gap-0.5 rounded-2xl bg-card p-3">
      <Text className="text-2xl font-black tabular-nums">{value}</Text>
      <Text className="text-xs font-semibold text-muted-foreground">{label}</Text>
    </View>
  );
}

function Row({ label, detail, onPress, icon }: { label: string; detail: string; onPress: () => void; icon: typeof Settings }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" className="flex-row items-center gap-3 px-4 py-3 active:opacity-60">
      <View className="size-9 items-center justify-center rounded-xl bg-secondary">
        <Icon as={icon} size={18} className="text-foreground" />
      </View>
      <View className="flex-1">
        <Text className="font-bold">{label}</Text>
        <Text className="text-xs text-muted-foreground">{detail}</Text>
      </View>
      <Icon as={ChevronRight} size={18} className="text-muted-foreground" />
    </Pressable>
  );
}
