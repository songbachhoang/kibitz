import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import * as React from 'react';
import { Pressable, View } from 'react-native';

/** A titled group of rows in one card, as in the plans library and the opening trainer. */
export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-2">
      <Text className="text-sm font-semibold text-muted-foreground">{title}</Text>
      <Card className="gap-0 py-1">{children}</Card>
    </View>
  );
}

export function Row({
  first,
  title,
  body,
  aside,
  onPress,
}: {
  first: boolean;
  title: string;
  body: string;
  /** A short note on the right of the title, e.g. "2/3". */
  aside?: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} className={`gap-0.5 px-4 py-3 active:bg-secondary ${first ? '' : 'border-t border-border'}`}>
      <View className="flex-row justify-between gap-3">
        <Text className="flex-1 font-medium">{title}</Text>
        {aside && <Text className="text-sm tabular-nums text-muted-foreground">{aside}</Text>}
      </View>
      <Text className="text-sm text-muted-foreground" numberOfLines={2}>
        {body}
      </Text>
    </Pressable>
  );
}
