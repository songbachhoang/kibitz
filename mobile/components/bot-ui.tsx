import { Text } from '@/components/ui/text';
import { setPrefs, usePlayPrefs, type PlaySide } from '@/lib/play';
import { cn } from '@/lib/utils';
import { BOTS, type Bot } from '@lib/bots';
import * as Haptics from 'expo-haptics';
import * as React from 'react';
import { Image, Pressable, ScrollView, View, type ImageSourcePropType } from 'react-native';

// How the bots look: a piece with a face on a coloured tile, from a green pawn (easy) up to the king.

const COLOR: Record<string, string> = {
  '400': '#2ed17a',
  '800': '#2dd4bf',
  '1200': '#5b8cff',
  '1500': '#8b5cf6',
  '1800': '#f5c542',
  '2100': '#ff8a3d',
  '2500': '#ff4d57',
  full: '#c3cbdd',
};

const FACE: Record<string, ImageSourcePropType> = {
  '400': require('@/assets/pieces/bots/400.png'),
  '800': require('@/assets/pieces/bots/800.png'),
  '1200': require('@/assets/pieces/bots/1200.png'),
  '1500': require('@/assets/pieces/bots/1500.png'),
  '1800': require('@/assets/pieces/bots/1800.png'),
  '2100': require('@/assets/pieces/bots/2100.png'),
  '2500': require('@/assets/pieces/bots/2500.png'),
  full: require('@/assets/pieces/bots/full.png'),
};

/** A bot's portrait: its piece, with a face, on its colour. */
export function BotTile({ bot, size = 44 }: { bot: Bot; size?: number }) {
  return (
    <View
      style={{ width: size, height: size, borderRadius: size * 0.28, borderCurve: 'continuous', backgroundColor: COLOR[bot.id] }}
      className="items-center justify-end overflow-hidden">
      <Image source={FACE[bot.id]} style={{ width: size * 0.9, height: size * 0.9 }} fadeDuration={0} />
    </View>
  );
}

const CHIP = 58;

/** The bots in a row, from easy to unbeatable, to pick one. */
export function BotChips({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const at = Math.max(
    0,
    BOTS.findIndex((b) => b.id === value)
  );
  const scroll = React.useRef<ScrollView>(null);
  // Start with the chosen one in view.
  React.useEffect(() => scroll.current?.scrollTo({ x: Math.max(0, at - 1) * (CHIP + 12), animated: false }), []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false} className="-mx-4" contentContainerClassName="gap-3 px-4">
      {BOTS.map((b) => {
        const on = b.id === value;
        return (
          <Pressable
            key={b.id}
            onPress={() => {
              Haptics.selectionAsync().catch(() => undefined);
              onChange(b.id);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={`${b.name}, ${b.who}`}
            className="items-center gap-1 active:opacity-70">
            <View style={{ borderRadius: 19, borderCurve: 'continuous', borderWidth: 2.5, padding: 2, borderColor: on ? '#2ed17a' : 'transparent' }}>
              <View style={{ opacity: on ? 1 : 0.55 }}>
                <BotTile bot={b} size={CHIP - 9} />
              </View>
            </View>
            <Text className={cn('text-[13px] font-extrabold tabular-nums', on ? 'text-primary' : 'text-muted-foreground')}>{b.short}</Text>
          </Pressable>
        );
      })}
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
