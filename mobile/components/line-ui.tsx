import { CardBoard } from '@/components/share-card';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import type { LinesStatus } from '@/lib/lines';
import { cn } from '@/lib/utils';
import { sanWords } from '@lib/levels';
import { fenAfter, type LineMistake } from '@lib/lines';
import { moveLabel } from '@lib/opening-trainer';
import type { Side } from '@lib/types';
import { Chess } from 'chess.js';
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import * as React from 'react';
import { ActivityIndicator, Pressable, useWindowDimensions, View } from 'react-native';

// Pieces shared by the screens of Your openings.

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const COLOR: Record<Side, string> = { w: 'White', b: 'Black' };

const TAG = { fix: ['bg-destructive/20', 'text-red-300'], open: ['bg-gold/20', 'text-gold'], solid: ['bg-primary/20', 'text-primary'], new: ['bg-blue-400/20', 'text-blue-300'] } as const;
export function Tag({ kind, children }: { kind: keyof typeof TAG; children: string }) {
  return (
    <View className={cn('self-start rounded-full px-2.5 py-1', TAG[kind][0])}>
      <Text className={cn('text-xs font-black', TAG[kind][1])}>{children}</Text>
    </View>
  );
}

/** The board after a move, with the move marked. */
export function AfterBoard({ path, san, side, size }: { path: string[]; san: string; side: Side; size: number }) {
  const { fen, last } = React.useMemo(() => {
    const m = new Chess(fenAfter(path)).move(san);
    return { fen: m.after, last: [m.from, m.to] as [string, string] };
  }, [path, san]);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Board after ${sanWords(san)}`}>
      <CardBoard card={{ fen, flipped: side === 'b', last }} size={size} />
    </View>
  );
}

/** "You keep playing 2…Qf6": the move to change first, and the way to change it. */
export function FixCard({ mistake: { spot, move, better }, beginner }: { mistake: LineMistake; beginner: boolean }) {
  const { width } = useWindowDimensions();
  const size = Math.floor(Math.min(width - 96, 264) / 8) * 8;
  return (
    <Card className="gap-3 border-2 border-destructive/50 px-4 py-4">
      <Tag kind="fix">Fix this first</Tag>
      <Text className="text-xl font-black">You keep playing {beginner ? sanWords(move.san) : moveLabel(spot.ply, move.san)}</Text>
      <View className="items-center">
        <AfterBoard path={spot.path} san={move.san} side={spot.side} size={size} />
      </View>
      <Text className="leading-6">
        In {move.games === spot.games ? `all ${move.games}` : `${move.games} of ${spot.games}`} games that got here as {COLOR[spot.side]}. There’s a better move, and it isn’t harder to play.
      </Text>
      <Button onPress={() => router.push(`/lines/fix/${spot.key}`)} accessibilityLabel={`Fix it: play ${sanWords(better)}`}>
        <Text>Fix it</Text>
      </Button>
    </Card>
  );
}

/** A row that leads somewhere. */
export function LinkRow({ first, title, detail, aside, children, onPress }: { first?: boolean; title: string; detail?: string; aside?: string; children?: React.ReactNode; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" className={cn('flex-row items-center gap-3 px-4 py-3.5 active:bg-secondary', !first && 'border-t border-border')}>
      <View className="flex-1 gap-1">
        <View className="flex-row items-baseline justify-between gap-3">
          <Text className="flex-1 font-bold">{title}</Text>
          {aside ? <Text className="text-sm tabular-nums text-muted-foreground">{aside}</Text> : null}
        </View>
        {detail ? <Text className="text-sm text-muted-foreground">{detail}</Text> : null}
        {children}
      </View>
      <Icon as={ChevronRight} size={18} className="text-muted-foreground" />
    </Pressable>
  );
}

/** What's going on in the background: games being read, moves being checked, or what went wrong. */
export function LinesProgress({ status, onRetry }: { status: LinesStatus; onRetry: () => void }) {
  if (status.reading)
    return (
      <Card className="flex-row items-center gap-3 px-4 py-4">
        <ActivityIndicator />
        <Text className="flex-1 font-bold">Reading your last three months of games…</Text>
      </Card>
    );
  if (status.checking)
    return (
      <Card className="gap-2.5 px-4 py-3.5">
        <Text className="text-sm font-bold text-muted-foreground">Checking the moves you repeat, on this phone…</Text>
        <Progress value={(status.checking.done / status.checking.total) * 100} />
      </Card>
    );
  if (status.error)
    return (
      <Card className="gap-3 px-4 py-4">
        <Text className="text-sm">{status.error}</Text>
        <Button size="sm" variant="secondary" onPress={onRetry}>
          <Text>Try again</Text>
        </Button>
      </Card>
    );
  return null;
}
