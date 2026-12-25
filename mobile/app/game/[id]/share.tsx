import { ShareCard } from '@/components/share-card';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { getReview, useGame, type MyGame } from '@/lib/my-games';
import { useReplay, type Replay } from '@/lib/replay';
import { asShared, copyMoves, PICTURE_WIDTH, shareLink, sharePicture } from '@/lib/share';
import { THEME } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { findCard, gameCard } from '@lib/share';
import type { Review } from '@lib/types';
import * as Haptics from 'expo-haptics';
import { Redirect, Stack, useLocalSearchParams } from 'expo-router';
import { Check, Copy, Link2, Share2 } from 'lucide-react-native';
import * as React from 'react';
import { ActivityIndicator, Pressable, ScrollView, Switch, useWindowDimensions, View } from 'react-native';

// Sharing a reviewed game: the picture as it will go out, and the ways to send it. A moment can go out
// as a question too ("find the move"), once you've answered it yourself.

export default function ShareScreen() {
  const { id, at } = useLocalSearchParams<{ id: string; at?: string }>();
  const game = useGame(id);
  const [review] = React.useState(() => getReview(id));
  if (!game || !review) return <Redirect href={{ pathname: '/game/[id]', params: { id } }} />;
  return <Loaded game={game} review={review} at={Number(at) || 0} />;
}

function Loaded({ game, review, at }: { game: MyGame; review: Review; at: number }) {
  const replay = useReplay(game, review);
  return replay && <ShareGame replay={replay} at={at} />;
}

function ShareGame({ replay, at }: { replay: Replay; at: number }) {
  const { game, review, side, moments, tried } = replay;
  const window = useWindowDimensions();
  const answered = moments.filter((m) => tried[m.ply]);
  /** The moment to ask about, by its ply; 0 for the game itself. */
  const [ply, setPly] = React.useState(() => (answered.some((m) => m.ply === at) ? at : 0));
  const [names, setNames] = React.useState(true);
  const [drawing, setDrawing] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [error, setError] = React.useState<string>();
  const picture = React.useRef<View>(null);

  const moment = answered.find((m) => m.ply === ply);
  const shared = React.useMemo(() => asShared(game, names), [game, names]);
  const card = React.useMemo(
    () => (moment ? findCard(shared, review, moment, side, game.side === side, names) : gameCard(shared, review, moments, side)),
    [moment, shared, review, side, game.side, names, moments]
  );
  // The picture is drawn at its real size and shown smaller, with room left for what's under it.
  const width = Math.min(window.width - 64, Math.max(220, (window.height - 420) / 1.25));

  async function attempt(f: () => Promise<unknown>) {
    setError(undefined);
    try {
      await f();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That didn’t work. Try again.');
      return false;
    }
  }
  async function send() {
    setDrawing(true);
    await attempt(() => sharePicture(picture));
    setDrawing(false);
  }
  async function copy() {
    if (!(await attempt(() => copyMoves(shared)))) return;
    setCopied(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
  }
  React.useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(t);
  }, [copied]);

  return (
    <ScrollView contentContainerClassName="gap-4 px-4 pb-10 pt-1" contentInsetAdjustmentBehavior="automatic">
      <Stack.Screen options={{ title: 'Share' }} />
      {answered.length > 0 && (
        <View className="flex-row rounded-xl bg-secondary p-1">
          <Choice on={!moment} onPress={() => setPly(0)}>
            The game
          </Choice>
          <Choice on={!!moment} onPress={() => setPly(moment?.ply ?? answered[0].ply)}>
            Find the move
          </Choice>
        </View>
      )}
      {moment && answered.length > 1 && (
        <View className="flex-row flex-wrap justify-center gap-2">
          {answered.map((m) => (
            <Pressable
              key={m.ply}
              onPress={() => setPly(m.ply)}
              accessibilityRole="button"
              accessibilityState={{ selected: m.ply === ply }}
              className={cn('h-10 justify-center rounded-full px-4', m.ply === ply ? 'bg-foreground' : 'bg-card')}>
              <Text className={cn('text-sm font-extrabold', m.ply === ply ? 'text-background' : 'text-foreground')}>{m.label}</Text>
            </Pressable>
          ))}
        </View>
      )}

      <View className="self-center overflow-hidden rounded-2xl border border-border" style={{ width, height: width * 1.25 }}>
        <View style={{ width: PICTURE_WIDTH, transformOrigin: 'top left', transform: [{ scale: width / PICTURE_WIDTH }] }}>
          <View ref={picture} collapsable={false}>
            <ShareCard card={card} width={PICTURE_WIDTH} find={!!moment} />
          </View>
        </View>
      </View>

      <View className="flex-row items-center justify-between rounded-2xl bg-card px-4 py-3">
        <Text className="font-bold">Show player names</Text>
        <Switch
          value={names}
          onValueChange={setNames}
          trackColor={{ true: THEME.dark.primary, false: THEME.dark.secondary }}
          accessibilityLabel="Show player names"
        />
      </View>

      <Button onPress={send} disabled={drawing}>
        {drawing ? <ActivityIndicator size="small" /> : <Icon as={Share2} size={20} className="text-primary-foreground" />}
        <Text>Share picture</Text>
      </Button>
      <View className="flex-row gap-3">
        <Button
          variant="secondary"
          className="flex-1 px-3"
          onPress={() => attempt(() => shareLink(shared, moment ? { ply: moment.ply, side, find: true } : { side }))}
          accessibilityHint="The link has the whole game in it">
          <Icon as={Link2} size={20} className="text-foreground" />
          <Text>Send link</Text>
        </Button>
        <Button variant="secondary" className="flex-1 px-3" onPress={copy} accessibilityHint="Copies the game as a PGN">
          <Icon as={copied ? Check : Copy} size={20} className="text-foreground" />
          <Text accessibilityLiveRegion="polite">{copied ? 'Copied' : 'Copy moves'}</Text>
        </Button>
      </View>
      {error && <Text className="text-center text-sm text-destructive">{error}</Text>}
    </ScrollView>
  );
}

function Choice({ on, onPress, children }: { on: boolean; onPress: () => void; children: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: on }}
      className={cn('flex-1 items-center rounded-lg py-2.5', on ? 'bg-card' : 'bg-transparent')}>
      <Text className={cn('text-sm font-bold', !on && 'text-muted-foreground')}>{children}</Text>
    </Pressable>
  );
}
