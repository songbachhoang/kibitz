import { MiniBoard } from '@/components/board/mini';
import { Bar } from '@/components/bar';
import { SectionTitle } from '@/components/game-ui';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { THEME } from '@/lib/theme';
import { cn } from '@/lib/utils';
import * as Haptics from 'expo-haptics';
import { Check, ChevronRight } from 'lucide-react-native';
import * as React from 'react';
import { Pressable, View } from 'react-native';

const night = THEME.dark;

/** A titled group of rows in one card. */
export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-2.5">
      <SectionTitle className="mt-0">{title}</SectionTitle>
      <Card className="gap-0 overflow-hidden py-0">{children}</Card>
    </View>
  );
}

export type Position = { fen: string; flipped?: boolean; squares?: readonly string[] };

/** A gold tick over the corner of a picture: this one's done. */
export function DoneMark({ size = 22 }: { size?: number }) {
  return (
    <View
      style={{
        position: 'absolute',
        right: -6,
        top: -6,
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 2.5,
        borderColor: night.card,
        backgroundColor: night.gold,
      }}
      className="items-center justify-center">
      <Check size={size * 0.56} strokeWidth={4.5} color="#2b1d00" />
    </View>
  );
}

/**
 * A row in a list of things to learn: its position on the left, what it is, and how far you've got.
 * `tag` is a word or two ahead of the text ("Basics"), `aside` a short note under it.
 */
export function Row({
  first,
  title,
  body,
  tag,
  aside,
  position,
  media,
  done,
  progress,
  lines = 3,
  onPress,
}: {
  first: boolean;
  title: string;
  body?: string;
  tag?: string;
  aside?: string;
  position?: Position;
  /** A picture of its own instead of a position. */
  media?: React.ReactNode;
  done?: boolean;
  /** From 0 to 1, once started. */
  progress?: number;
  lines?: number;
  onPress: () => void;
}) {
  const under = [tag, aside].filter(Boolean).join(' · ');
  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => undefined);
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={[title, done && 'done', under, body].filter(Boolean).join('. ')}
      className={cn('flex-row items-center gap-3.5 px-3.5 py-3 active:bg-secondary', !first && 'border-t border-border')}>
      {position || media ? (
        <View>
          {position ? <MiniBoard {...position} size={72} /> : media}
          {done && <DoneMark />}
        </View>
      ) : null}
      <View className="flex-1 gap-0.5">
        <Text className="text-[16px] font-extrabold leading-[21px]" numberOfLines={2}>
          {title}
        </Text>
        {body ? (
          <Text className="text-[13px] leading-[18px] text-muted-foreground" numberOfLines={lines}>
            {body}
          </Text>
        ) : null}
        {under ? <Text className={cn('text-[12px] font-bold', done ? 'text-gold' : 'text-muted-foreground')}>{under}</Text> : null}
        {progress ? <Bar value={progress} height={6} className="mt-1" /> : null}
      </View>
      <ChevronRight size={18} color={night.mutedForeground} />
    </Pressable>
  );
}
