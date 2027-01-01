import { BotTile, SidePicker } from '@/components/bot-ui';
import { Footer, SectionTitle } from '@/components/game-ui';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { drawSide, setPrefs, startPlay, usePlayPrefs } from '@/lib/play';
import { cn } from '@/lib/utils';
import { BOTS } from '@lib/bots';
import * as Haptics from 'expo-haptics';
import { Stack } from 'expo-router';
import { Check } from 'lucide-react-native';
import * as React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

// Set up a game against a bot: which one, and your side.

export default function PlayBotScreen() {
  const { bot, suggested, side } = usePlayPrefs();
  const start = () => startPlay({ bot: bot.id, side: drawSide(side) });
  return (
    <>
      <Stack.Screen options={{ title: 'Play a bot' }} />
      <ScrollView contentContainerClassName="gap-3 p-4 pb-8" contentInsetAdjustmentBehavior="automatic">
        <SectionTitle className="mt-0">You play</SectionTitle>
        <SidePicker />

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
              <BotTile bot={b} size={60} />
              <View className="flex-1 gap-0.5">
                <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1">
                  <Text className="text-[17px] font-black">{b.name}</Text>
                  {b.id === suggested.id ? (
                    <View className="rounded-full bg-primary/20 px-2 py-0.5">
                      <Text className="text-xs font-extrabold text-primary">Your level</Text>
                    </View>
                  ) : null}
                </View>
                <Text className="text-[13px] leading-[18px] text-muted-foreground">
                  {b.who}. {b.plays}
                </Text>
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
