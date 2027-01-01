import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import * as Haptics from 'expo-haptics';
import * as React from 'react';
import { Pressable, View } from 'react-native';

/** One of a few, side by side: a level, a colour, which list. The chosen one is raised and lighter. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { key: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label?: string;
}) {
  return (
    <View className="h-12 flex-row rounded-2xl bg-card p-1" style={{ borderCurve: 'continuous' }} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => {
              if (!on) Haptics.selectionAsync().catch(() => undefined);
              onChange(o.key);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            style={{ borderCurve: 'continuous', backgroundColor: on ? '#36425f' : 'transparent' }}
            className="flex-1 items-center justify-center rounded-xl px-1">
            <Text className={cn('text-[15px] font-extrabold', !on && 'text-muted-foreground')} numberOfLines={1}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
