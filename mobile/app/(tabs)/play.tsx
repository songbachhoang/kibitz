import { BotTile } from '@/components/bot-ui';
import { GameRow } from '@/components/game-cards';
import { IconButton, ScreenHeader, SectionTitle, StreakPill, Tile } from '@/components/game-ui';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useMyGames } from '@/lib/my-games';
import { removePlay, usePlayPrefs, useUnfinished } from '@/lib/play';
import { CANCELABLE } from '@/lib/utils';
import { getBot } from '@lib/bots';
import { LESSONS } from '@lib/opening-lessons';
import { moveNumber, type PlayGame } from '@lib/play';
import { router } from 'expo-router';
import { BookOpen, Crown, GitBranch, Settings, Shuffle, Swords, X } from 'lucide-react-native';
import * as React from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';

// Play: a bot near your rating, a game from an opening or an endgame you're learning, and the games
// you haven't finished. What you play here gets the same review as your online games.

export default function PlayTab() {
  const { bot, suggested } = usePlayPrefs();
  const unfinished = useUnfinished();
  const games = useMyGames();
  const played = React.useMemo(() => games.filter((g) => g.source === 'matewise').slice(0, 5), [games]);
  return (
    <ScrollView contentContainerClassName="gap-4 px-4 pb-12" contentInsetAdjustmentBehavior="automatic">
      <ScreenHeader
        title="Play"
        right={
          <>
            <StreakPill onPress={() => router.push('/you')} />
            <IconButton onPress={() => router.push('/settings')} accessibilityLabel="Settings">
              <Icon as={Settings} size={18} className="text-foreground" />
            </IconButton>
          </>
        }
      />

      <View className="gap-4 rounded-3xl border-b-4 border-primary-lip bg-primary/15 p-4">
        <View className="flex-row items-center gap-3">
          <BotTile bot={bot} size={60} />
          <View className="flex-1 gap-0.5">
            <Text className="text-xl font-black">{bot.name}</Text>
            <Text className="text-sm text-muted-foreground">
              {bot.id === suggested.id ? 'Close to your level. ' : ''}
              {bot.plays}
            </Text>
          </View>
        </View>
        <Button onPress={() => router.push('/play/bot')}>
          <Icon as={Swords} size={20} className="text-primary-foreground" />
          <Text>Play a bot</Text>
        </Button>
      </View>

      <View className="flex-row gap-2.5">
        <Tile
          title="Both sides"
          detail="Move freely and see what Stockfish thinks"
          color="#5b8cff"
          icon={<GitBranch size={22} color="#0b1020" />}
          onPress={() => router.push('/board')}
        />
        <Tile
          title="Chess960"
          detail="A new starting position every game"
          color="#c084fc"
          icon={<Shuffle size={22} color="#0b1020" />}
          onPress={() => router.push('/play/chess960')}
        />
      </View>

      <View className="flex-row gap-2.5">
        <Tile
          title="From an opening"
          detail={`${LESSONS.length} openings, starting where the lesson ends`}
          color="#c9a66b"
          icon={<BookOpen size={22} color="#0b1020" />}
          onPress={() => router.push('/play/openings')}
        />
        <Tile
          title="From an endgame"
          detail="Win it or hold it, against the bot you pick"
          color="#8b5cf6"
          icon={<Crown size={22} color="#0b1020" />}
          onPress={() => router.push('/endgames')}
        />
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
    <Pressable
      onPress={() => router.push({ pathname: '/play/[id]', params: { id: g.id } })}
      accessibilityRole="button"
      accessibilityLabel={`Go on against ${bot.name}, ${detail}`}
      className="flex-row items-center gap-3 rounded-2xl border-b-4 border-black/30 bg-card p-3 active:mt-[2px] active:border-b-2">
      <BotTile bot={bot} />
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
    </Pressable>
  );
}
