import { noteOpened } from '@/lib/activity';
import { PlayItOut } from '@/components/play-it-out';
import { StaticBoard } from '@/components/static-board';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useEndgames } from '@/lib/store';
import { getEndgame, goalText, keyFen, userSide } from '@lib/endgames';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { Platform, ScrollView, useWindowDimensions, View } from 'react-native';

// One endgame: the idea, the key position with the squares that matter, and the goal to play for.
const SERIF = { fontFamily: Platform.select({ ios: 'Georgia', default: 'serif' }) };

export default function EndgameScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const e = getEndgame(id);
  const stats = useEndgames()[id];
  const { width } = useWindowDimensions();
  const boardSize = Math.floor((width - 32) / 8) * 8;
  React.useEffect(() => {
    if (e) noteOpened('endgame', e.id);
  }, [e]);

  if (!e) {
    return (
      <View className="flex-1 items-center justify-center p-6">
        <Stack.Screen options={{ title: 'Endgame' }} />
        <Text className="text-muted-foreground">This endgame isn't in the school.</Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: e.group }} />
      <ScrollView contentContainerClassName="gap-4 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-1">
          <Text className="text-2xl font-black tracking-tight">{e.title}</Text>
          <Text className="text-muted-foreground">{e.summary}</Text>
        </View>
        {e.idea.map((p, i) => (
          <Text key={i} style={SERIF} className="text-base leading-6">
            {p}
          </Text>
        ))}
        <View className="gap-2">
          <StaticBoard fen={keyFen(e)} squares={e.key.squares} size={boardSize} flipped={userSide(e) === 'b'} />
          <Text className="text-center text-sm text-muted-foreground">{e.key.caption}</Text>
        </View>
        <View className="gap-1.5 rounded-lg bg-secondary p-3">
          <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">Your goal</Text>
          <Text className="text-sm">{goalText(e)}</Text>
          {stats?.doneAt ? (
            <Text className="text-sm text-muted-foreground">
              {e.goal === 'win' ? 'Won' : 'Held'} in {stats.bestMoves} moves at best · {stats.tries} {stats.tries === 1 ? 'try' : 'tries'}
            </Text>
          ) : stats?.tries ? (
            <Text className="text-sm text-muted-foreground">
              Not yet · {stats.tries} {stats.tries === 1 ? 'try' : 'tries'}
            </Text>
          ) : null}
        </View>
        <Button onPress={() => router.push(`/endgames/play/${e.id}`)}>
          <Text>Play it out against Stockfish</Text>
        </Button>
        <PlayItOut start={e.start} from={{ title: e.title, plan: e.summary }} label="Play it against a bot" />
      </ScrollView>
    </>
  );
}
