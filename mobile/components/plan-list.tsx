import { Text } from '@/components/ui/text';
import * as React from 'react';
import { View } from 'react-native';

/** A short list of plans, each one a line a coach would say. */
export function PlanList({ title, items }: { title?: string; items: string[] }) {
  return (
    <View className="gap-1.5">
      {title && <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">{title}</Text>}
      {items.map((item, i) => (
        <View key={i} className="flex-row gap-2">
          <Text className="text-sm text-muted-foreground">•</Text>
          <Text className="flex-1 text-sm leading-5">{item}</Text>
        </View>
      ))}
    </View>
  );
}
