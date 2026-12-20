import { AccuracyRing, IconButton, ScreenHeader, SectionTitle, StreakPill } from '@/components/game-ui';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { LevelCards } from '@/components/level-picker';
import { NextStepCard, StartHere } from '@/components/start-here';
import { UsernameForm } from '@/components/username-form';
import { APP_NAME } from '@/lib/brand';
import { answerSuggestion, setLevel, useLevel, useLevelPrompt } from '@/lib/level';
import { hasUsername, SITES, syncGames, updateAccount, useAccount, useMyGames, useSyncState, type MyGame } from '@/lib/my-games';
import { askForReminders, declineReminders } from '@/lib/notifications';
import { useDeck } from '@/lib/store';
import { useStreak } from '@/lib/streak';
import { cn } from '@/lib/utils';
import { SITE_NAME, type Site } from '@lib/importers';
import { LEVELS } from '@lib/levels';
import { deckStatus } from '@lib/srs';
import { THEME } from '@/lib/theme';
import { router } from 'expo-router';
import { Flame, RefreshCw, Settings, Swords } from 'lucide-react-native';
import * as React from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, View } from 'react-native';

// Home. First launch is two steps that move on by themselves: your level, then your usernames (or
// "I don't have an account yet"). Without an account, Home is the Start here path. With one, your
// recent games from Chess.com and Lichess, newest first, under the cards your level puts first.

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export default function Home() {
  const account = useAccount();
  if (hasUsername(account)) return <YourGames />;
  if (account.level === undefined) return <LevelStep />;
  if (!account.noAccount) return <AccountStep />;
  return <LearnHome />;
}

function LevelStep() {
  return (
    <>
      <ScrollView contentContainerClassName="gap-5 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <ScreenHeader title={APP_NAME} />
        <View className="gap-1">
          <StepDots step={1} />
          <Text className="text-2xl font-black tracking-tight">How well do you know chess?</Text>
          <Text className="text-muted-foreground">It decides what comes first. You can change it in Settings.</Text>
        </View>
        <LevelCards onPick={setLevel} />
        <Button variant="outline" onPress={() => setLevel('auto')}>
          <Text>Not sure: use my rating</Text>
        </Button>
      </ScrollView>
    </>
  );
}

function AccountStep() {
  const account = useAccount();
  const beginner = account.level === 'beginner';
  return (
    <>
      <ScrollView contentContainerClassName="gap-5 p-4 pb-12" contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled">
        <ScreenHeader title={APP_NAME} />
        <View className="gap-1">
          <StepDots step={2} />
          <Text className="text-2xl font-black tracking-tight">Where do you play?</Text>
          <Text className="text-muted-foreground">Free reviews of your games, then a lesson from each one.</Text>
        </View>
        {beginner && (
          <Button onPress={() => updateAccount({ noAccount: true })}>
            <Text>I don't have an account yet</Text>
          </Button>
        )}
        <UsernameForm submitLabel="Show my games" onSaved={() => undefined} />
        {!beginner && (
          <Button variant="outline" onPress={() => updateAccount({ noAccount: true })}>
            <Text>I don't have an account yet</Text>
          </Button>
        )}
        <View className="flex-row justify-between">
          <Button variant="link" className="px-0" onPress={() => updateAccount({ level: undefined })}>
            <Text>‹ Change level</Text>
          </Button>
          <Button variant="link" className="px-0" onPress={() => router.push('/engine-check')}>
            <Text>Try a sample game</Text>
          </Button>
        </View>
      </ScrollView>
    </>
  );
}

/** Home before any account: the Start here path, and a way in for your games once you've played. */
function LearnHome() {
  return (
    <>
      <ScrollView contentContainerClassName="gap-4 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <ScreenHeader
          title="Learn to play"
          right={
            <>
              <StreakPill onPress={() => router.push('/you')} />
              <IconButton onPress={() => router.push('/settings')} accessibilityLabel="Settings">
                <Icon as={Settings} size={20} className="text-foreground" />
              </IconButton>
            </>
          }
        />
        <StartHere />
        <Card className="gap-3 py-4">
          <CardHeader className="px-4">
            <CardTitle>Played a game?</CardTitle>
            <CardDescription>Add your Chess.com or Lichess username, and every game you play becomes a free review and a lesson.</CardDescription>
          </CardHeader>
          <View className="flex-row gap-2 px-4">
            <Button size="sm" variant="outline" className="flex-1" onPress={() => router.push('/settings')}>
              <Text>Add my username</Text>
            </Button>
            <Button size="sm" variant="outline" className="flex-1" onPress={() => router.push('/train')}>
              <Text>Training</Text>
            </Button>
          </View>
        </Card>
      </ScrollView>
    </>
  );
}

function YourGames() {
  const account = useAccount();
  const games = useMyGames();
  const sync = useSyncState();
  const deck = useDeck();
  const level = useLevel();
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
      <FlatList
        data={shown}
        keyExtractor={(g) => g.id}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="gap-2.5 px-4 pb-12"
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={refresh} tintColor={THEME.dark.mutedForeground} />}
        ListHeaderComponent={
          <View className="gap-3 pb-1">
            <ScreenHeader
              title="Games"
              right={
                <>
                  <StreakPill onPress={() => router.push('/you')} />
                  <IconButton onPress={refresh} disabled={sync.busy} accessibilityLabel="Check for new games">
                    <Icon as={RefreshCw} size={18} className={cn('text-foreground', sync.busy && 'opacity-40')} />
                  </IconButton>
                  <IconButton onPress={() => router.push('/settings')} accessibilityLabel="Settings">
                    <Icon as={Settings} size={18} className="text-foreground" />
                  </IconButton>
                </>
              }
            />
            <NextUp games={shown} due={deckStatus(deck, Date.now()).due.length} />
            <LevelPrompt />
            {level === 'beginner' && <NextStepCard />}
            {deck.length > 0 && account.reminders === undefined && <ReminderPrompt />}
            {SITES.map((s) =>
              sync.errors[s] ? (
                <Text key={s} className="text-sm text-destructive">
                  {sync.errors[s]}
                </Text>
              ) : null
            )}
            {both && <SiteFilter value={site} onChange={setSite} />}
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

/**
 * Once: "choose your level" on installs from before levels, or a level your ratings point to. Either
 * answer puts it away for good (for that level).
 */
function LevelPrompt() {
  const prompt = useLevelPrompt();
  const level = useLevel();
  if (!prompt) return null;
  if (prompt.kind === 'choose') {
    return (
      <Card className="gap-3 py-4">
        <CardHeader className="px-4">
          <CardTitle>New: choose your level</CardTitle>
          <CardDescription>
            You're on {LEVELS[level].name}, the app as it was. Just starting puts the basics first; Club puts openings and endgames first.
          </CardDescription>
        </CardHeader>
        <View className="flex-row gap-2 px-4">
          <Button
            size="sm"
            className="flex-1"
            onPress={() => {
              updateAccount({ levelAsked: true });
              router.push('/settings');
            }}>
            <Text>Choose</Text>
          </Button>
          <Button size="sm" variant="ghost" className="flex-1" onPress={() => updateAccount({ levelAsked: true })}>
            <Text>Keep {LEVELS[level].name}</Text>
          </Button>
        </View>
      </Card>
    );
  }
  return (
    <Card className="gap-3 py-4">
      <CardHeader className="px-4">
        <CardTitle>Switch to {LEVELS[prompt.level].name}?</CardTitle>
        <CardDescription>
          Your {SITE_NAME[prompt.site]} rating ({prompt.rating}) looks like {LEVELS[prompt.level].name} level. {LEVELS[prompt.level].changes}
        </CardDescription>
      </CardHeader>
      <View className="flex-row gap-2 px-4">
        <Button size="sm" className="flex-1" onPress={() => answerSuggestion(level, prompt.level)}>
          <Text>Switch</Text>
        </Button>
        <Button size="sm" variant="ghost" className="flex-1" onPress={() => answerSuggestion(level)}>
          <Text>Keep {LEVELS[level].name}</Text>
        </Button>
      </View>
    </Card>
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

const OUTCOME_STYLE = {
  win: { letter: 'W', className: 'bg-primary/20', text: 'text-primary' },
  loss: { letter: 'L', className: 'bg-destructive/20', text: 'text-destructive' },
  draw: { letter: 'D', className: 'bg-secondary', text: 'text-muted-foreground' } };

function GameRow({ game }: { game: MyGame }) {
  const o = game.outcome ? OUTCOME_STYLE[game.outcome] : undefined;
  const opponent = game.side === 'w' ? game.black : game.side === 'b' ? game.white : `${game.white} vs ${game.black}`;
  const accuracy = game.side && game.summary?.accuracy[game.side];
  const detail = [capitalize(game.timeClass), game.opening, ago(game.endTime)].filter(Boolean).join(' · ');
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/game/[id]', params: { id: game.id } })}
      className="flex-row items-center gap-3 rounded-2xl border-b-4 border-black/30 bg-card p-3 active:mt-[2px] active:border-b-2"
      accessibilityRole="button">
      <View className={cn('size-11 items-center justify-center rounded-xl', o?.className ?? 'bg-secondary')}>
        <Text className={cn('text-lg font-black', o?.text ?? 'text-muted-foreground')}>{o?.letter ?? '·'}</Text>
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="font-extrabold" numberOfLines={1}>
          {game.side ? `vs ${opponent}` : opponent}
        </Text>
        <Text className="text-xs text-muted-foreground" numberOfLines={1}>
          {detail}
        </Text>
      </View>
      {accuracy != null ? (
        <AccuracyRing value={accuracy} size={44} />
      ) : (
        <View className="rounded-full bg-primary/15 px-3 py-1.5">
          <Text className="text-sm font-extrabold text-primary">Review</Text>
        </View>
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

/** Onboarding progress: two dots, the current one long and green. */
function StepDots({ step }: { step: 1 | 2 }) {
  return (
    <View className="mb-2 flex-row items-center gap-1.5" accessibilityLabel={`Step ${step} of 2`}>
      {[1, 2].map((n) => (
        <View key={n} className={cn('h-2 rounded-full', n === step ? 'w-8 bg-primary' : n < step ? 'w-2 bg-primary' : 'w-2 bg-secondary')} />
      ))}
    </View>
  );
}

/**
 * The one thing to do next, big: replay the mistakes that are due, else review the newest game not
 * reviewed yet, else train.
 */
function NextUp({ games, due }: { games: MyGame[]; due: number }) {
  const fresh = games.find((g) => !g.summary);
  const streak = useStreak();
  const matchup = fresh && (fresh.side === 'w' ? `vs ${fresh.black}` : fresh.side === 'b' ? `vs ${fresh.white}` : `${fresh.white} vs ${fresh.black}`);
  const [title, detail, label, go] = due
    ? [`${plural(due, 'mistake')} due`, 'Replay the moments from your games before they slip away.', 'Replay them', () => router.push('/review')]
    : fresh
      ? [matchup!, `${capitalize(fresh.timeClass) ?? 'Game'} · ${ago(fresh.endTime)} ago · not reviewed yet`, 'Review this game', () => router.push({ pathname: '/game/[id]', params: { id: fresh.id } })]
      : ['All caught up', 'Every game is reviewed. Keep the streak going with a few puzzles.', 'Train', () => router.push('/train')];
  return (
    <View className="gap-4 overflow-hidden rounded-3xl border-b-4 border-primary-lip bg-primary/15 p-5">
      <View className="flex-row items-center gap-2">
        <Icon as={due ? Flame : Swords} size={16} className="text-primary" />
        <Text className="text-xs font-black uppercase tracking-widest text-primary">
          {due ? 'Due today' : fresh ? 'Next up' : streak.today ? 'Done for today' : 'Keep your streak'}
        </Text>
      </View>
      <View className="gap-1">
        <Text className="text-2xl font-black tracking-tight" numberOfLines={1}>
          {title}
        </Text>
        <Text className="text-sm text-muted-foreground">{detail}</Text>
      </View>
      <Button onPress={go}>
        <Text>{label}</Text>
      </Button>
    </View>
  );
}
