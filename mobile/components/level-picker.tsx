import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { LEVEL_ORDER, LEVELS, type Level } from '@lib/levels';
import * as React from 'react';
import { Pressable, View } from 'react-native';

/** The three levels as a segmented control, as in Settings. */
export function LevelSegment({ value, onChange }: { value: Level; onChange: (l: Level) => void }) {
  return (
    <View className="flex-row rounded-lg bg-secondary p-1" accessibilityRole="tablist">
      {LEVEL_ORDER.map((l) => (
        <Pressable
          key={l}
          onPress={() => onChange(l)}
          accessibilityRole="tab"
          accessibilityState={{ selected: value === l }}
          // Only the colour changes with the selection: NativeWind can't add shadow classes at runtime.
          className={cn('flex-1 items-center rounded-md py-1.5', value === l ? 'bg-background' : 'bg-transparent')}>
          <Text className={cn('text-sm font-medium', value !== l && 'text-muted-foreground')}>{LEVELS[l].name}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** The three levels as tappable cards, as at first launch. */
export function LevelCards({ value, onPick }: { value?: Level; onPick: (l: Level) => void }) {
  return (
    <View className="gap-3">
      {LEVEL_ORDER.map((l) => (
        <Pressable key={l} onPress={() => onPick(l)} accessibilityRole="button" accessibilityLabel={`${LEVELS[l].name}. ${LEVELS[l].who}`}>
          <Card className={cn('gap-1 px-4 py-4', value === l && 'border-primary')}>
            <CardTitle>{LEVELS[l].name}</CardTitle>
            <CardDescription>{LEVELS[l].who}</CardDescription>
          </Card>
        </Pressable>
      ))}
    </View>
  );
}
