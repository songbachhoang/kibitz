import { Text } from '@/components/ui/text';
import { setPrefs, usePlayPrefs, type PlaySide } from '@/lib/play';
import { cn } from '@/lib/utils';
import { BOTS, type Bot } from '@lib/bots';
import * as Haptics from 'expo-haptics';
import * as React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

// How the bots look: a coloured tile with their strength, from green (easy) to red.

const COLOR: Record<string, string> = {
  '400': '#2ed17a',
  '800': '#2dd4bf',
  '1200': '#5b8cff',
  '1500': '#8b5cf6',
  '1800': '#f5c542',
  '2100': '#ff8a3d',
  '2500': '#ff4d57',
  full: '#f4f6fa',
};

export function BotTile({ bot, size = 44 }: { bot: Bot; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.28, backgroundColor: COLOR[bot.id] }} className="items-center justify-center">
      <Text style={{ fontSize: size * 0.32, lineHeight: size * 0.42 }} className="font-black text-[#0b1020]" numberOfLines={1}>
        {bot.short}
      </Text>
    </View>
  );
}

/** The bots' strengths as a row of chips. */
export function BotChips({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const at = Math.max(
    0,
    BOTS.findIndex((b) => b.id === value)
  );
  const scroll = React.useRef<ScrollView>(null);
  // Start with the chosen one in view.
  React.useEffect(() => scroll.current?.scrollTo({ x: Math.max(0, at - 1) * 70, animated: false }), []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false} className="-mx-4" contentContainerClassName="gap-2 px-4">
      {BOTS.map((b) => (
        <Pressable
          key={b.id}
          onPress={() => {
            Haptics.selectionAsync().catch(() => undefined);
            onChange(b.id);
          }}
          accessibilityRole="radio"
          accessibilityState={{ checked: b.id === value }}
          accessibilityLabel={`${b.name}, ${b.who}`}
          className={cn(
            'min-w-[62px] items-center rounded-full border-2 px-3 py-2',
            b.id === value ? 'border-primary bg-primary/15' : 'border-border bg-card'
          )}>
          <Text className={cn('font-extrabold tabular-nums', b.id === value ? 'text-primary' : 'text-foreground')}>{b.short}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const SIDES: { side: PlaySide; label: string }[] = [
  { side: 'w', label: 'White' },
  { side: 'random', label: 'Random' },
  { side: 'b', label: 'Black' },
];

/** Your side in the next game: White, Black or either. Remembered. */
export function SidePicker() {
  const { side } = usePlayPrefs();
  return (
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
  );
}
