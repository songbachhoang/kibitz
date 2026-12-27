import { Footer } from '@/components/game-ui';
import { AfterBoard, COLOR, plural } from '@/components/line-ui';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { markDone } from '@/lib/activity';
import { useLevel } from '@/lib/level';
import { useLines, type LinesView } from '@/lib/lines';
import { pickLine } from '@/lib/store';
import { cn } from '@/lib/utils';
import { sanWords } from '@lib/levels';
import { fixTitle, whyNot, whyThis } from '@lib/line-notes';
import { lineMistakes, pathText, type LineMistake } from '@lib/lines';
import { moveLabel } from '@lib/opening-trainer';
import type { Side } from '@lib/types';
import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';

// Changing one opening move: yours and the better one side by side, with the reason, and you decide.
// For a position with no set answer, the moves that hold up, to pick one from.

export default function FixScreen() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const { view } = useLines();
  const beginner = useLevel() === 'beginner';
  // Fixed when it opens: Stockfish may still be looking at other moves, and choosing changes the list.
  const [found] = React.useState(() => (view ? find(view, key) : undefined));
  if (!found)
    return (
      <View className="flex-1 items-center justify-center gap-4 p-6">
        <Stack.Screen options={{ title: 'Your move' }} />
        <Text className="text-center text-muted-foreground">Your games from the last three months don’t have this position any more.</Text>
        <Button onPress={() => router.back()}>
          <Text>Back</Text>
        </Button>
      </View>
    );
  return found.mistake ? <Fix mistake={found.mistake} view={found.view} beginner={beginner} /> : <Pick id={key} {...found} beginner={beginner} />;
}

type Found = { view: LinesView; path: string[]; side: Side; options: string[]; mistake?: LineMistake };

function find(view: LinesView, key: string): Found | undefined {
  // Also one you've dealt with, to change your mind.
  const kept = view.picks[key];
  const { [key]: _own, ...others } = view.picks;
  const mistake = view.mistakes.find((m) => m.spot.key === key) ?? lineMistakes(view.games, view.spots, view.evals, others, true).find((m) => m.spot.key === key);
  if (mistake) return { view, path: mistake.spot.path, side: mistake.spot.side, options: [], mistake };
  const open = view.open.find((o) => o.spot.key === key);
  const spot = view.spots.yours.get(key);
  const path = spot?.path ?? kept?.path;
  if (!path) return undefined;
  const options = [...new Set([...(kept ? [kept.san] : []), ...(open?.options ?? spot?.moves.slice(0, 3).map((m) => m.san) ?? [])])];
  return { view, path, side: path.length % 2 ? 'b' : 'w', options };
}

function choose(key: string, pick: { san: string; path: string[]; was?: string; kept?: boolean }) {
  pickLine(key, { ...pick, at: Date.now() });
  markDone(`linefix:${key}`);
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
  if (pick.kept) router.back();
  // The position itself, then what comes after the new move.
  else router.replace({ pathname: '/lines/practice', params: { side: pick.path.length % 2 ? 'b' : 'w', path: pick.path.join('_'), chosen: pick.san } });
}

function Fix({ mistake: { spot, move, better }, view, beginner }: { mistake: LineMistake; view: LinesView; beginner: boolean }) {
  const { width } = useWindowDimensions();
  const size = Math.floor(Math.min((width - 44) / 2, 240) / 8) * 8;
  const name = (san: string) => (beginner ? sanWords(san) : moveLabel(spot.ply, san));
  const texts = React.useMemo(
    () => ({
      bad: whyNot({ path: spot.path, played: move.san, before: view.evals[spot.key], after: view.evals[move.to], beginner }),
      good: whyThis(spot.path, better, move.san),
    }),
    [spot, move, better, view, beginner]
  );
  return (
    <>
      <Stack.Screen options={{ title: `As ${COLOR[spot.side]}` }} />
      <ScrollView contentContainerClassName="gap-4 px-4 pb-8 pt-2" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-1">
          <Text className="text-3xl font-black tracking-tight" accessibilityRole="header">
            {fixTitle(spot.path, better, beginner)}
          </Text>
          <Text className="text-muted-foreground">
            You played {name(move.san)} in {move.games} of {plural(spot.games, 'game')} here.
          </Text>
        </View>
        <View className="flex-row justify-between">
          {([move.san, better] as const).map((san, i) => (
            <View key={san} className="items-center gap-2">
              <AfterBoard path={spot.path} san={san} side={spot.side} size={size} />
              <Text className={cn('text-center font-black', i ? 'text-primary' : 'text-red-300')} style={{ maxWidth: size }}>
                {name(san)}
              </Text>
            </View>
          ))}
        </View>
        <Card className="gap-1 px-4 py-4">
          <Text className="font-black">What goes wrong</Text>
          <Text className="leading-6">{texts.bad}</Text>
        </Card>
        <Card className="gap-1 px-4 py-4">
          <Text className="font-black">Why {name(better)} works</Text>
          <Text className="leading-6">{texts.good}</Text>
        </Card>
      </ScrollView>
      <Footer>
        <View className="flex-1 gap-2.5">
          <Button onPress={() => choose(spot.key, { san: better, path: spot.path, was: move.san })}>
            <Text>Use {name(better)} from now on</Text>
          </Button>
          <Button variant="secondary" onPress={() => choose(spot.key, { san: move.san, path: spot.path, kept: true })}>
            <Text>Keep {name(move.san)}</Text>
          </Button>
        </View>
      </Footer>
    </>
  );
}

function Pick({ id, path, side, options, view, beginner }: Found & { id: string; beginner: boolean }) {
  const { width } = useWindowDimensions();
  const size = Math.floor(Math.min(width * 0.36, 180) / 8) * 8;
  const spot = view.spots.yours.get(id);
  const now = view.picks[id]?.san;
  const [san, setSan] = React.useState(now ?? options[0]);
  const name = (m: string) => (beginner ? sanWords(m) : moveLabel(path.length, m));
  return (
    <>
      <Stack.Screen options={{ title: `As ${COLOR[side]}` }} />
      <ScrollView contentContainerClassName="gap-4 px-4 pb-8 pt-2" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-1">
          <Text className="text-3xl font-black tracking-tight" accessibilityRole="header">
            {now ? 'Your move here' : 'Pick one and stick to it'}
          </Text>
          <Text className="leading-6 text-muted-foreground">
            {path.length ? `After ${pathText(path)}` : 'Your first move'}
            {spot && !now ? `, you played ${spot.moves.length} different moves in ${spot.games} games. These all hold up.` : '.'}
          </Text>
        </View>
        {options.map((m) => {
          const games = spot?.moves.find((x) => x.san === m)?.games ?? 0;
          return (
            <Pressable
              key={m}
              onPress={() => {
                Haptics.selectionAsync().catch(() => undefined);
                setSan(m);
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked: san === m }}
              className={cn('flex-row gap-3 rounded-2xl border-2 bg-card p-3', san === m ? 'border-primary' : 'border-transparent')}>
              <AfterBoard path={path} san={m} side={side} size={size} />
              <View className="flex-1 gap-1">
                <Text className="text-lg font-black">{name(m)}</Text>
                <Text className="text-xs font-bold text-muted-foreground">{games ? `You played it ${games === 1 ? 'once' : `${games} times`}` : 'New to you'}</Text>
                <Text className="text-sm leading-5">{whyThis(path, m)}</Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
      <Footer>
        <Button className="flex-1" onPress={() => (san === now ? router.back() : choose(id, { san, path, was: now }))}>
          <Text>{san === now ? 'Keep it' : `Use ${name(san)} from now on`}</Text>
        </Button>
      </Footer>
    </>
  );
}
