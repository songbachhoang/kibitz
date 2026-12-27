import { GameRow } from '@/components/game-cards';
import { IconButton, ScreenHeader, SectionTitle, StreakPill } from '@/components/game-ui';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { UsernameForm } from '@/components/username-form';
import { APP_NAME } from '@/lib/brand';
import { useLevel } from '@/lib/level';
import { hasUsername, SITES, syncGames, useAccount, useMyGames, useSyncState } from '@/lib/my-games';
import { BATCH, reviewAll, stopReviewing, useReviewQueue, waiting, type Queue } from '@/lib/review-queue';
import { SAMPLE_REVIEW } from '@/lib/sample-game';
import { THEME } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { SITE_NAME, type Site } from '@lib/importers';
import { router } from 'expo-router';
import { RefreshCw, Settings } from 'lucide-react-native';
import * as React from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, View } from 'react-native';

// Every game from your Chess.com and Lichess accounts and the ones you played here, newest first. Home
// shows the latest few.

export default function GamesTab() {
  const account = useAccount();
  const games = useMyGames();
  return hasUsername(account) || games.length ? <YourGames /> : <NoAccount />;
}

const headerRight = (extra?: React.ReactNode) => (
  <>
    <StreakPill onPress={() => router.push('/you')} />
    {extra}
    <IconButton onPress={() => router.push('/settings')} accessibilityLabel="Settings">
      <Icon as={Settings} size={18} className="text-foreground" />
    </IconButton>
  </>
);

function NoAccount() {
  return (
    <ScrollView contentContainerClassName="gap-5 p-4 pb-12" contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled">
      <ScreenHeader title="Games" right={headerRight()} />
      <View className="gap-1">
        <Text className="text-2xl font-black tracking-tight">Where do you play?</Text>
        <Text className="text-muted-foreground">
          Add your username and every game you play becomes a free review: the moments that mattered, to replay on the board.
        </Text>
      </View>
      <UsernameForm submitLabel="Show my games" onSaved={() => undefined} />
      <Button variant="link" className="px-0" onPress={() => router.push(SAMPLE_REVIEW)}>
        <Text>Try a sample game</Text>
      </Button>
    </ScrollView>
  );
}

function YourGames() {
  const account = useAccount();
  const games = useMyGames();
  const sync = useSyncState();
  const both = !!(account.chesscom && account.lichess);
  const online = hasUsername(account);
  const [site, setSite] = React.useState<Site | 'all'>('all');
  const [pulling, setPulling] = React.useState(false);
  const shown = both && site !== 'all' ? games.filter((g) => g.source === site) : games;
  const left = shown.filter((g) => !g.summary).length;
  const todo = waiting(shown);
  const queue = useReviewQueue();
  const beginner = useLevel() === 'beginner';

  async function refresh() {
    setPulling(true);
    await syncGames({ force: true }).catch(() => undefined);
    setPulling(false);
  }

  return (
    <FlatList
      data={shown}
      keyExtractor={(g) => g.id}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerClassName="gap-2.5 px-4 pb-12"
      refreshControl={online ? <RefreshControl refreshing={pulling} onRefresh={refresh} tintColor={THEME.dark.mutedForeground} /> : undefined}
      ListHeaderComponent={
        <View className="gap-3 pb-1">
          <ScreenHeader
            title="Games"
            subtitle={shown.length ? (left ? `${left} not reviewed yet` : 'All reviewed') : undefined}
            right={headerRight(
              online && (
                <IconButton onPress={refresh} disabled={sync.busy} accessibilityLabel="Check for new games">
                  <Icon as={RefreshCw} size={18} className={cn('text-foreground', sync.busy && 'opacity-40')} />
                </IconButton>
              )
            )}
          />
          {SITES.map((s) =>
            sync.errors[s] ? (
              <Text key={s} className="text-sm text-destructive">
                {sync.errors[s]}
              </Text>
            ) : null
          )}
          {!online && (
            <Button variant="outline" onPress={() => router.push('/settings')}>
              <Text>Add my Chess.com or Lichess games</Text>
            </Button>
          )}
          {both && <SiteFilter value={site} onChange={setSite} />}
          {queue ? (
            <QueueCard queue={queue} />
          ) : todo.length > 1 ? (
            <Button variant="secondary" onPress={() => reviewAll(shown, beginner)}>
              <Text>{todo.length > BATCH ? `Review your ${BATCH} newest games` : `Review all ${todo.length} games`}</Text>
            </Button>
          ) : null}
          {shown.length > 0 && <SectionTitle>Recent games</SectionTitle>}
        </View>
      }
      renderItem={({ item }) => <GameRow game={item} />}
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
        <View className="gap-2 pt-4">
          <Text className="text-center text-sm leading-5 text-muted-foreground">
            Any other game: open it on Chess.com or Lichess, tap Share and pick {APP_NAME}.
          </Text>
          {__DEV__ && (
            <Button variant="link" onPress={() => router.push('/engine-check')}>
              <Text className="text-muted-foreground">Engine check (dev)</Text>
            </Button>
          )}
        </View>
      }
    />
  );
}

/** The games being reviewed one after another, then what that gave. */
function QueueCard({ queue: { ids, done, failed, now } }: { queue: Queue }) {
  const total = ids.length;
  const over = done >= total;
  const reviewed = done - failed;
  const vs = now && (now.game.side === 'w' ? now.game.black : now.game.white);
  return (
    <Card className="gap-2.5 px-4 py-4">
      <Text className="text-lg font-black">{over ? `${reviewed} ${reviewed === 1 ? 'game' : 'games'} reviewed` : `Reviewing game ${done + 1} of ${total}`}</Text>
      {over ? (
        <Text className="leading-6 text-muted-foreground">
          {failed ? `${failed} couldn’t be reviewed. Open ${failed === 1 ? 'it' : 'them'} to try again. ` : ''}Open any of them for the moments that mattered.
        </Text>
      ) : (
        <>
          <Text className="text-muted-foreground" numberOfLines={1}>
            {vs ? `Your game vs ${vs}` : 'Getting ready…'}
          </Text>
          <Progress value={((done + (now?.part ?? 0)) / total) * 100} />
          <Text className="text-xs text-muted-foreground">Keep this page open. If you leave, it goes on when you’re back.</Text>
        </>
      )}
      <Button size="sm" variant="secondary" onPress={stopReviewing}>
        <Text>{over ? 'Done' : 'Stop'}</Text>
      </Button>
    </Card>
  );
}

function SiteFilter({ value, onChange }: { value: Site | 'all'; onChange: (v: Site | 'all') => void }) {
  const options: (Site | 'all')[] = ['all', ...SITES];
  return (
    <View className="flex-row rounded-xl bg-secondary p-1">
      {options.map((o) => (
        <Pressable
          key={o}
          onPress={() => onChange(o)}
          accessibilityRole="tab"
          accessibilityState={{ selected: value === o }}
          // Only the colour changes with the selection: NativeWind can't add shadow classes at runtime.
          className={cn('flex-1 items-center rounded-lg py-2', value === o ? 'bg-card' : 'bg-transparent')}>
          <Text className={cn('text-sm font-bold', value !== o && 'text-muted-foreground')}>{o === 'all' ? 'All' : SITE_NAME[o]}</Text>
        </Pressable>
      ))}
    </View>
  );
}
