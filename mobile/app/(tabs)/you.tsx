import { AccuracyRing, IconButton, ScreenHeader, SectionTitle } from '@/components/game-ui';
import { PatternCard } from '@/components/pattern-card';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useLevel } from '@/lib/level';
import { useMyGames } from '@/lib/my-games';
import { useBasics, useDeck, useGames, usePractice } from '@/lib/store';
import { useStreak } from '@/lib/streak';
import { THEME } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { LEVELS } from '@lib/levels';
import { router } from 'expo-router';
import { ChevronRight, Flame, Info, Settings } from 'lucide-react-native';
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

  // Your accuracy in reviewed games, oldest first, the last ten.
  const accuracies = games
    .filter((g) => g.side && g.summary?.accuracy[g.side] != null)
    .slice(0, 10)
    .map((g) => g.summary!.accuracy[g.side!] as number)
    .reverse();
  const average = accuracies.length ? Math.round(accuracies.reduce((a, b) => a + b, 0) / accuracies.length) : null;
  const reviewed = games.filter((g) => g.summary).length;
  const solved = Object.values(practice).reduce((n, t) => n + (t?.solved.length ?? 0), 0);
  const lessonsDone = Object.keys(basics.lessons).length + Object.values(basics.puzzles).reduce((n, t) => n + (t?.solved.length ?? 0), 0);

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
      <View className="gap-4 rounded-3xl border-b-4 border-gold-lip bg-gold/15 p-5">
        <View className="flex-row items-center gap-4">
          <Flame size={52} color={night.gold} fill={streak.today ? night.gold : 'transparent'} />
          <View className="flex-1">
            <Text className="text-4xl font-black tabular-nums text-gold">{streak.count}</Text>
            <Text className="font-bold">day streak</Text>
            <Text className="text-xs text-muted-foreground">
              {streak.today ? 'Today counts. See you tomorrow.' : streak.count ? 'Review a game or train today to keep it.' : 'Review a game or train to start one.'}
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
      </View>

      <View className="flex-row gap-3">
        <Stat value={reviewed} label="games reviewed" />
        <Stat value={lessons.length} label="lessons" />
        <Stat value={solved + lessonsDone} label="puzzles and tasks" />
      </View>

      {average != null && (
        <Card className="gap-4 px-4 py-4">
          <View className="flex-row items-center gap-4">
            <AccuracyRing value={average} size={64} stroke={6} />
            <View className="flex-1">
              <Text className="text-lg font-bold">Average accuracy</Text>
              <Text className="text-sm text-muted-foreground">Your last {accuracies.length} reviewed games, oldest on the left.</Text>
            </View>
          </View>
          <Bars values={accuracies} />
        </Card>
      )}

      <PatternCard />

      <SectionTitle>More</SectionTitle>
      <Card className="gap-0 py-1">
        <Row label="Settings" detail="Level, usernames, reminders" onPress={() => router.push('/settings')} icon={Settings} />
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

/** Accuracy per game as bars, coloured like the ring. */
function Bars({ values }: { values: number[] }) {
  return (
    <View className="h-16 flex-row items-end gap-1.5">
      {/* Ten slots, so two games don't fill the card; heights from 40% accuracy up, where games differ. */}
      {Array.from({ length: 10 }, (_, i) => values[i]).map((v, i) =>
        v == null ? (
          <View key={i} className="h-2 flex-1 rounded-md bg-secondary" />
        ) : (
          <View
            key={i}
            style={{ height: `${Math.max(10, ((v - 40) / 60) * 100)}%`, backgroundColor: v >= 85 ? night.primary : v >= 70 ? night.gold : '#ff8a3d' }}
            className="flex-1 rounded-md"
          />
        ),
      )}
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
