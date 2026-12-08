import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { UsernameForm } from '@/components/username-form';
import { APP_NAME } from '@/lib/brand';
import { hasUsername, SITES, syncGames, useAccount, useMyGames, useSyncState, type MyGame } from '@/lib/my-games';
import { askForReminders, declineReminders } from '@/lib/notifications';
import { useDeck } from '@/lib/store';
import { cn } from '@/lib/utils';
import { SITE_NAME, type Site } from '@lib/importers';
import { deckStatus } from '@lib/srs';
import { router, Stack } from 'expo-router';
import { RefreshCw, Settings } from 'lucide-react-native';
import * as React from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, View } from 'react-native';

// Home: your recent games from Chess.com and Lichess, newest first. Before any username is saved,
// the first-launch form. Training sits above the list, with the due cards when there are some.

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export default function Home() {
  const account = useAccount();
  if (!hasUsername(account)) return <Welcome />;
  return <YourGames />;
}

function Welcome() {
  return (
    <>
      <Stack.Screen options={{ title: APP_NAME, headerLargeTitle: true, headerRight: () => null }} />
      <ScrollView contentContainerClassName="gap-6 p-4 pb-12" contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled">
        <Text className="text-lg text-muted-foreground">Free reviews of your games, then a lesson from each one.</Text>
        <UsernameForm submitLabel="Show my games" onSaved={() => undefined} />
        <Button variant="link" onPress={() => router.push('/engine-check')}>
          <Text>Try a sample game</Text>
        </Button>
      </ScrollView>
    </>
  );
}

function YourGames() {
  const account = useAccount();
  const games = useMyGames();
  const sync = useSyncState();
  const deck = useDeck();
  const both = !!(account.chesscom && account.lichess);
  const [site, setSite] = React.useState<Site | 'all'>('all');
  const [pulling, setPulling] = React.useState(false);
  const shown = both && site !== 'all' ? games.filter((g) => g.source === site) : games;

  async function refresh() {
    setPulling(true);
    await syncGames({ force: true }).catch(() => undefined);
    setPulling(false);
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Your games',
          headerLargeTitle: true,
          headerRight: () => (
            <View className="flex-row items-center gap-4">
              <Pressable onPress={refresh} disabled={sync.busy} hitSlop={10} accessibilityLabel="Check for new games">
                <Icon as={RefreshCw} size={20} className={cn('text-foreground', sync.busy && 'opacity-40')} />
              </Pressable>
              <Pressable onPress={() => router.push('/settings')} hitSlop={10} accessibilityLabel="Settings">
                <Icon as={Settings} size={20} className="text-foreground" />
              </Pressable>
            </View>
          ),
        }}
      />
      <FlatList
        data={shown}
        keyExtractor={(g) => g.id}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="px-4 pb-12"
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={refresh} />}
        ListHeaderComponent={
          <View className="gap-3 pb-2 pt-2">
            <TrainingCard due={deckStatus(deck, Date.now()).due.length} />
            {deck.length > 0 && account.reminders === undefined && <ReminderPrompt />}
            {SITES.map((s) =>
              sync.errors[s] ? (
                <Text key={s} className="text-sm text-destructive">
                  {sync.errors[s]}
                </Text>
              ) : null
            )}
            {both && <SiteFilter value={site} onChange={setSite} />}
          </View>
        }
        renderItem={({ item }) => <GameRow game={item} />}
        ItemSeparatorComponent={() => <View className="h-px bg-border" />}
        ListEmptyComponent={
          sync.busy ? (
            <View className="items-center gap-3 py-12">
              <ActivityIndicator />
              <Text className="text-muted-foreground">Fetching your games…</Text>
            </View>
          ) : (
            <View className="items-center gap-3 py-12">
              <Text className="text-center text-muted-foreground">
                No games yet{site !== 'all' ? ` from ${SITE_NAME[site]}` : ''}. Play one, then pull down to check again.
              </Text>
            </View>
          )
        }
        ListFooterComponent={
          __DEV__ ? (
            <Button variant="link" className="mt-6" onPress={() => router.push('/engine-check')}>
              <Text className="text-muted-foreground">Engine check (dev)</Text>
            </Button>
          ) : null
        }
      />
    </>
  );
}

function TrainingCard({ due }: { due: number }) {
  return (
    <Pressable onPress={() => router.push('/train')} accessibilityRole="button">
      <Card className={cn('flex-row items-center justify-between gap-2 px-4 py-4', due > 0 && 'border-primary')}>
        <View className="flex-1 gap-0.5">
          <CardTitle>{due ? `${plural(due, 'mistake')} to review today` : 'Training'}</CardTitle>
          <CardDescription>{due ? 'Replay the moments from your games that are due.' : 'Your pattern, practice puzzles and the concept library.'}</CardDescription>
        </View>
        <Text className="font-medium text-muted-foreground">Training ›</Text>
      </Card>
    </Pressable>
  );
}

/** Asked once, after the first lesson put cards in the deck: the moment a reminder means something. */
function ReminderPrompt() {
  const deck = useDeck();
  return (
    <Card className="gap-3 py-4">
      <CardHeader className="px-4">
        <CardTitle>Get a nudge when they're due?</CardTitle>
        <CardDescription>
          {plural(deck.length, 'mistake')} from your lessons will come back for review. We can remind you on the morning they're due, and when new games are ready.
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

function SiteFilter({ value, onChange }: { value: Site | 'all'; onChange: (v: Site | 'all') => void }) {
  const options: (Site | 'all')[] = ['all', ...SITES];
  return (
    <View className="flex-row rounded-lg bg-secondary p-1">
      {options.map((o) => (
        <Pressable
          key={o}
          onPress={() => onChange(o)}
          accessibilityRole="tab"
          accessibilityState={{ selected: value === o }}
          // Only the colour changes with the selection: NativeWind can't add shadow classes at runtime.
          className={cn('flex-1 items-center rounded-md py-1.5', value === o ? 'bg-background' : 'bg-transparent')}>
          <Text className={cn('text-sm font-medium', value !== o && 'text-muted-foreground')}>{o === 'all' ? 'All' : SITE_NAME[o]}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const OUTCOME_STYLE = {
  win: { letter: 'W', className: 'bg-green-100 dark:bg-green-950', text: 'text-green-700 dark:text-green-400' },
  loss: { letter: 'L', className: 'bg-red-100 dark:bg-red-950', text: 'text-red-700 dark:text-red-400' },
  draw: { letter: 'D', className: 'bg-secondary', text: 'text-muted-foreground' },
};

function GameRow({ game }: { game: MyGame }) {
  const o = game.outcome ? OUTCOME_STYLE[game.outcome] : undefined;
  const opponent = game.side === 'w' ? game.black : game.side === 'b' ? game.white : `${game.white} vs ${game.black}`;
  const accuracy = game.side && game.summary?.accuracy[game.side];
  const detail = [capitalize(game.timeClass), game.opening, ago(game.endTime)].filter(Boolean).join(' · ');
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/game/[id]', params: { id: game.id } })}
      className="flex-row items-center gap-3 py-3 active:opacity-60"
      accessibilityRole="button">
      <View className={cn('size-9 items-center justify-center rounded-full border border-border', o?.className ?? 'bg-secondary')}>
        <Text className={cn('text-sm font-semibold', o?.text ?? 'text-muted-foreground')}>{o?.letter ?? '·'}</Text>
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="font-semibold" numberOfLines={1}>
          {game.side ? `vs ${opponent}` : opponent}
        </Text>
        <Text className="text-xs text-muted-foreground" numberOfLines={1}>
          {detail}
        </Text>
      </View>
      {accuracy != null ? (
        <View className="items-end">
          <Text className="font-semibold tabular-nums">{accuracy}%</Text>
          <Text className="text-[11px] text-muted-foreground">accuracy</Text>
        </View>
      ) : (
        <Text className="font-medium text-muted-foreground">Review ›</Text>
      )}
    </Pressable>
  );
}

const capitalize = (s?: string) => (s ? s[0].toUpperCase() + s.slice(1) : undefined);

function ago(t: number) {
  const m = Math.max(0, Math.round((Date.now() - t) / 60_000));
  if (m < 60) return `${m}m`;
  if (m < 48 * 60) return `${Math.round(m / 60)}h`;
  if (m < 14 * 24 * 60) return `${Math.round(m / 1440)}d`;
  return new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
