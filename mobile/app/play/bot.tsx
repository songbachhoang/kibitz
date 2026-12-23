import { BotTile } from '@/components/bot-ui';
import { Footer, SectionTitle } from '@/components/game-ui';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { setPrefs, startPlay, usePlayPrefs, type PlaySide } from '@/lib/play';
import { cn } from '@/lib/utils';
import { BOTS } from '@lib/bots';
import * as Haptics from 'expo-haptics';
import { Stack } from 'expo-router';
import { Check } from 'lucide-react-native';
import * as React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

// Set up a game against a bot: which one, and your side.

const SIDES: { side: PlaySide; label: string }[] = [
  { side: 'w', label: 'White' },
  { side: 'random', label: 'Random' },
  { side: 'b', label: 'Black' },
];

export default function PlayBotScreen() {
  const { bot, suggested, side } = usePlayPrefs();
  const start = () => startPlay({ bot: bot.id, side: side === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : side });
  return (
    <>
      <Stack.Screen options={{ title: 'Play a bot' }} />
      <ScrollView contentContainerClassName="gap-3 p-4 pb-8" contentInsetAdjustmentBehavior="automatic">
        <SectionTitle className="mt-0">You play</SectionTitle>
        <View className="flex-row rounded-xl bg-secondary p-1" accessibilityRole="radiogroup">
          {SIDES.map((s) => (
            <Pressable
              key={s.side}
              onPress={() => {
                Haptics.selectionAsync().catch(() => undefined);
                setPrefs({ side: s.side });
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked: side === s.side }}
              className={cn('flex-1 items-center rounded-lg py-2.5', side === s.side ? 'bg-card' : 'bg-transparent')}>
              <Text className={cn('font-bold', side !== s.side && 'text-muted-foreground')}>{s.label}</Text>
            </Pressable>
          ))}
        </View>

        <SectionTitle>Against</SectionTitle>
        <Card className="gap-0 overflow-hidden py-0">
          {BOTS.map((b, i) => (
            <Pressable
              key={b.id}
              onPress={() => {
                Haptics.selectionAsync().catch(() => undefined);
                setPrefs({ bot: b.id });
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked: b.id === bot.id }}
              accessibilityLabel={`${b.name}. ${b.who}. ${b.plays}`}
              className={cn(
                'flex-row items-center gap-3 px-4 py-3 active:bg-secondary',
                i > 0 && 'border-t border-border',
                b.id === bot.id && 'bg-primary/10'
              )}>
              <BotTile bot={b} />
              <View className="flex-1">
                <Text className="font-extrabold">
                  {b.who}
                  {b.id === suggested.id ? <Text className="text-sm font-bold text-primary"> · your level</Text> : null}
                </Text>
                <Text className="text-sm text-muted-foreground">{b.plays}</Text>
              </View>
              {b.id === bot.id && <Icon as={Check} size={22} strokeWidth={3} className="text-primary" />}
            </Pressable>
          ))}
        </Card>
        <Text className="px-1 text-xs text-muted-foreground">
          The numbers are estimates, from the bots playing each other. Games here don’t change your level.
        </Text>
      </ScrollView>
      <Footer>
        <Button className="flex-1" onPress={start}>
          <Text>Play {bot.name}</Text>
        </Button>
      </Footer>
    </>
  );
}
