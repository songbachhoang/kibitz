import { LookAtIt } from '@/components/look-at-game';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { hasUnsaved } from '@/lib/board';
import { arrive, type Arrived, clearSharedText, fromChesscom, fromLichess, sharedText } from '@/lib/incoming';
import { getAccount } from '@/lib/my-games';
import { ImportError, type ChesscomRef } from '@lib/importers';
import { readIncoming } from '@lib/incoming';
import { router, Stack, useLocalSearchParams, useNavigation } from 'expo-router';
import * as React from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';

// What another app shared with Matewise. One of your games goes straight to its review; anyone else's
// opens on the board first. A Chess.com link doesn't say whose game it is, and Chess.com only gives out
// games by player: when it's none of the players we know of, this asks for one.

type Step =
  | { at: 'working' }
  | { at: 'who'; ref: ChesscomRef; tried: string[]; problem?: string }
  | { at: 'position'; fen: string }
  /** `again`: trying again can help (the site couldn't be reached). */
  | { at: 'failed'; message: string; again: boolean }
  | { at: 'open'; arrived: Arrived };

export default function IncomingScreen() {
  const { at } = useLocalSearchParams<{ at?: string }>();
  return <Incoming key={at} />;
}

function Incoming() {
  const [text] = React.useState(sharedText);
  const [step, setStep] = React.useState<Step>({ at: 'working' });
  const live = React.useRef(true);
  const nav = useNavigation();

  /** Back to Both sides: the board under this screen when that's where the moves are, not a second copy of it. */
  function toMoves() {
    const under = nav.getState()?.routes.at(-2);
    if (under?.name === 'board' && !(under.params as { game?: string } | undefined)?.game) router.back();
    else router.replace('/board');
  }

  const open = React.useCallback((arrived: Arrived) => {
    if (arrived.yours) router.replace({ pathname: '/game/[id]', params: { id: arrived.game.id } });
    else setStep({ at: 'open', arrived });
  }, []);

  const begin = React.useCallback(async () => {
    setStep({ at: 'working' });
    let asked = false; // got as far as asking a site
    try {
      const got = readIncoming(text);
      if (got.kind === 'matewise') return router.replace({ pathname: '/shared', params: { g: got.packed } });
      if (got.kind === 'game') return open(arrive(got.game));
      if (got.kind === 'position') {
        if (hasUnsaved()) return setStep({ at: 'position', fen: got.fen });
        return router.replace({ pathname: '/board', params: { fen: got.fen } });
      }
      asked = true;
      if (got.kind === 'lichess') {
        const arrived = await fromLichess(got.id, got.side);
        return void (live.current && open(arrived));
      }
      const you = getAccount().chesscom;
      const names = [...got.names, ...(you && !got.names.some((n) => n.toLowerCase() === you.toLowerCase()) ? [you] : [])];
      const arrived = await fromChesscom(got.ref, names);
      if (!live.current) return;
      if (arrived) open(arrived);
      else setStep({ at: 'who', ref: got.ref, tried: names });
    } catch (e) {
      if (live.current)
        setStep({
          at: 'failed',
          message: e instanceof Error ? e.message : 'That couldn’t be opened.',
          again: !(e instanceof ImportError && e.status < 429) && asked,
        });
    }
  }, [text, open]);

  React.useEffect(() => {
    live.current = true;
    clearSharedText();
    const t = setTimeout(begin, 0);
    return () => {
      live.current = false;
      clearTimeout(t);
    };
  }, [begin]);

  if (step.at === 'open') return <LookAtIt game={step.arrived.game} from={step.arrived.from} />;
  if (step.at === 'who') return <Who key={step.tried.join()} step={step} onFound={open} onMiss={setStep} />;
  return (
    <View className="flex-1 items-center justify-center gap-4 p-6">
      <Stack.Screen options={{ title: 'Shared with you' }} />
      {step.at === 'working' && (
        <>
          <ActivityIndicator />
          <Text className="text-muted-foreground">Getting the game…</Text>
        </>
      )}
      {step.at === 'position' && (
        <>
          <Text className="text-center text-muted-foreground">The free board has moves you haven’t saved. This position takes their place.</Text>
          <Button onPress={() => router.replace({ pathname: '/board', params: { fen: step.fen } })}>
            <Text>Open the position</Text>
          </Button>
          <Button variant="secondary" onPress={toMoves}>
            <Text>Go to my moves</Text>
          </Button>
        </>
      )}
      {step.at === 'failed' && (
        <>
          <Text className="text-center text-muted-foreground" accessibilityLiveRegion="polite">
            {step.message}
          </Text>
          {step.again && (
            <Button onPress={begin}>
              <Text>Try again</Text>
            </Button>
          )}
          <Button variant={step.again ? 'ghost' : 'default'} onPress={() => router.dismissTo('/')}>
            <Text>Go to Home</Text>
          </Button>
        </>
      )}
    </View>
  );
}

function Who({ step, onFound, onMiss }: { step: Extract<Step, { at: 'who' }>; onFound: (a: Arrived) => void; onMiss: (s: Step) => void }) {
  const [name, setName] = React.useState('');
  const [problem, setProblem] = React.useState(step.problem);
  const [busy, setBusy] = React.useState(false);
  const live = React.useRef(true);
  React.useEffect(() => {
    live.current = true;
    return () => void (live.current = false);
  }, []);

  async function find() {
    const who = name.trim().replace(/^@/, '');
    if (!who || busy) return;
    setBusy(true);
    setProblem(undefined);
    try {
      const arrived = await fromChesscom(step.ref, [who], true);
      if (!live.current) return;
      if (arrived) return onFound(arrived);
      onMiss({ ...step, tried: [who], problem: undefined });
    } catch (e) {
      if (live.current) setProblem(e instanceof Error ? e.message : 'That didn’t work. Try again.');
    }
    if (live.current) setBusy(false);
  }

  return (
    <ScrollView contentContainerClassName="gap-4 px-4 pb-6 pt-1" contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'Shared with you' }} />
      <View className="gap-1">
        <Text className="text-2xl font-black tracking-tight" accessibilityRole="header">
          Who played this game?
        </Text>
        <Text className="leading-6 text-muted-foreground">
          {step.tried.length ? `It isn’t one of ${step.tried.map((n) => `${n}’s`).join(' or ')} games. ` : ''}
          Chess.com finds games by player, so type the username of either one.
        </Text>
      </View>
      <View className="gap-1.5">
        <Input
          defaultValue=""
          onChangeText={setName}
          onSubmitEditing={find}
          placeholder="Chess.com username"
          autoFocus
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          returnKeyType="search"
          aria-invalid={!!problem}
          className={problem ? 'border-destructive' : undefined}
          accessibilityLabel="Chess.com username of either player"
        />
        {problem && (
          <Text className="text-sm text-destructive" accessibilityLiveRegion="polite">
            {problem}
          </Text>
        )}
      </View>
      <Button onPress={find} disabled={busy || !name.trim()}>
        {busy && <ActivityIndicator size="small" />}
        <Text>{busy ? 'Looking…' : 'Find the game'}</Text>
      </Button>
      <Text className="text-sm leading-5 text-muted-foreground">
        A game that just ended can take a few minutes to show up. Sharing its PGN instead of the link works right away, without a name.
      </Text>
    </ScrollView>
  );
}
