import { MiniBoard } from '@/components/board/mini';
import { BotTile } from '@/components/bot-ui';
import { GameRow } from '@/components/game-cards';
import { ScreenHeader, SectionTitle, Tile } from '@/components/game-ui';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Panel, Raised } from '@/components/ui/raised';
import { Text } from '@/components/ui/text';
import { useMyGames } from '@/lib/my-games';
import { drawSide, removePlay, startPlay, usePlayPrefs, useUnfinished } from '@/lib/play';
import { playPosition } from '@/lib/positions';
import { CANCELABLE } from '@/lib/utils';
import { getBot } from '@lib/bots';
import { LESSONS } from '@lib/opening-lessons';
import { moveNumber, type PlayGame } from '@lib/play';
import { router } from 'expo-router';
import { Swords, X } from 'lucide-react-native';
import * as React from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';

// Play: a bot near your rating, a game from an opening or an endgame you're learning, and the games
// you haven't finished. What you play here gets the same review as your online games.

export default function PlayTab() {
  const { bot, side, suggested } = usePlayPrefs();
  const unfinished = useUnfinished();
  const games = useMyGames();
  const played = React.useMemo(() => games.filter((g) => g.source === 'matewise').slice(0, 5), [games]);
  return (
    <ScrollView contentContainerClassName="gap-4 px-4 pb-12" contentInsetAdjustmentBehavior="automatic">
      <ScreenHeader title="Play" />

      <Panel tone="primary" className="gap-4">
        <View className="flex-row items-center gap-3">
          <BotTile bot={bot} size={84} />
          <View className="flex-1 gap-0.5">
            <Text className="text-xl font-black">{bot.name}</Text>
            <Text className="text-sm text-muted-foreground">
              {bot.id === suggested.id ? 'Close to your level. ' : ''}
              {bot.plays}
            </Text>
          </View>
        </View>
        <View className="flex-row gap-3">
          <Button variant="secondary" onPress={() => router.push('/play/bot')} accessibilityLabel="Choose another bot or side">
            <Text>Change</Text>
          </Button>
          <Button className="flex-1" onPress={() => startPlay({ bot: bot.id, side: drawSide(side) })}>
            <Icon as={Swords} size={20} className="text-primary-foreground" />
            <Text>Play {bot.name}</Text>
          </Button>
        </View>
      </Panel>

      <View className="gap-2.5">
        <View className="flex-row gap-2.5">
          <Tile title="Free board" detail="Move both sides and see the best moves" color="#5b8cff" piece="wq" onPress={() => router.push('/board')} />
          <Tile title="Chess960" detail="A new starting position every game" color="#c084fc" piece="wn" onPress={() => router.push('/play/chess960')} />
        </View>

        <View className="flex-row gap-2.5">
          <Tile
            title="From an opening"
            detail={`${LESSONS.length} openings, starting where the lesson ends`}
            color="#c9a66b"
            piece="wp"
            onPress={() => router.push('/play/openings')}
          />
          <Tile
            title="From an endgame"
            detail="Win it or hold it, against the bot you pick"
            color="#8b5cf6"
            piece="wk"
            onPress={() => router.push('/endgames')}
          />
        </View>
      </View>

      {unfinished.length > 0 && (
        <>
          <SectionTitle>Unfinished</SectionTitle>
          <View className="gap-2.5">
            {unfinished.map((g) => (
              <Unfinished key={g.id} game={g} />
            ))}
          </View>
        </>
      )}

      {played.length > 0 && (
        <>
          <SectionTitle>Your games here</SectionTitle>
          <View className="gap-2.5">
            {played.map((g) => (
              <GameRow key={g.id} game={g} />
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}

function Unfinished({ game: g }: { game: PlayGame }) {
  const bot = getBot(g.bot)!;
  const detail = [`Move ${moveNumber(g)}`, g.side === 'w' ? 'You’re White' : 'You’re Black', g.from?.title].filter(Boolean).join(' · ');
  return (
    <Raised
      onPress={() => router.push({ pathname: '/play/[id]', params: { id: g.id } })}
      accessibilityRole="button"
      accessibilityLabel={`Go on against ${bot.name}, ${detail}`}
      className="flex-row items-center gap-3 rounded-2xl bg-card p-2.5 pr-3">
      <MiniBoard {...playPosition(g)!} size={64} />
      <View className="flex-1 gap-0.5">
        <Text className="font-extrabold">vs {bot.name}</Text>
        <Text className="text-xs text-muted-foreground" numberOfLines={1}>
          {detail}
        </Text>
      </View>
      <Pressable
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Remove this game"
        className="size-9 items-center justify-center rounded-full bg-secondary active:opacity-60"
        onPress={() =>
          Alert.alert(
            'Remove this game?',
            'It won’t be reviewed or saved.',
            [
              { text: 'Keep it', style: 'cancel' },
              { text: 'Remove', style: 'destructive', onPress: () => removePlay(g.id) },
            ],
            CANCELABLE
          )
        }>
        <Icon as={X} size={16} className="text-muted-foreground" />
      </Pressable>
    </Raised>
  );
}
