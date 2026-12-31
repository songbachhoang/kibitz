import { Footer } from '@/components/game-ui';
import { Figure, Page, Prose, usePageBoard } from '@/components/page';
import { PlayItOut } from '@/components/play-it-out';
import { StageEmpty } from '@/components/stage';
import { StaticBoard } from '@/components/static-board';
import { Button } from '@/components/ui/button';
import { Panel } from '@/components/ui/raised';
import { Text } from '@/components/ui/text';
import { noteOpened } from '@/lib/activity';
import { useEndgames } from '@/lib/store';
import { getEndgame, goalText, keyFen, userSide } from '@lib/endgames';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { View } from 'react-native';

// One endgame: the idea, the key position with the squares that matter, and the goal to play for.
export default function EndgameScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const e = getEndgame(id);
  const stats = useEndgames()[id];
  const size = usePageBoard();
  React.useEffect(() => {
    if (e) noteOpened('endgame', e.id);
  }, [e]);

  if (!e) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <StageEmpty>This endgame isn't in the school.</StageEmpty>
      </>
    );
  }
  const tries = stats?.tries ? `${stats.tries} ${stats.tries === 1 ? 'try' : 'tries'}` : undefined;

  return (
    <View className="flex-1">
      <Stack.Screen options={{ title: e.group }} />
      <Page title={e.title} summary={e.summary}>
        <Figure caption={e.key.caption}>
          <StaticBoard fen={keyFen(e)} squares={e.key.squares} size={size} flipped={userSide(e) === 'b'} />
        </Figure>
        <Prose>{e.idea}</Prose>
        <Panel tone={stats?.doneAt ? 'gold' : 'card'} className="gap-1">
          <Text className="text-[13px] font-extrabold text-gold">{stats?.doneAt ? (e.goal === 'win' ? 'Won' : 'Held') : 'Your goal'}</Text>
          <Text className="text-[17px] font-bold leading-6">{goalText(e)}</Text>
          {stats?.doneAt ? (
            <Text className="text-[15px] text-muted-foreground">
              Your best: {stats.bestMoves} moves, in {tries}
            </Text>
          ) : tries ? (
            <Text className="text-[15px] text-muted-foreground">Not yet, after {tries}</Text>
          ) : null}
        </Panel>
        <PlayItOut start={e.start} from={{ title: e.title, plan: e.summary }} label="Play it against a bot instead" />
      </Page>
      <Footer>
        <Button className="flex-1" onPress={() => router.push(`/endgames/play/${e.id}`)}>
          <Text>{stats?.doneAt ? 'Play it again' : e.goal === 'win' ? 'Try to win it' : 'Try to hold it'}</Text>
        </Button>
      </Footer>
    </View>
  );
}
