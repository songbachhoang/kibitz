import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { startPlay, usePlayPrefs } from '@/lib/play';
import { boardOf, type PlayFrom } from '@lib/play';
import { START_FEN } from '@lib/openings';
import type { Side } from '@lib/types';
import { Swords } from 'lucide-react-native';
import * as React from 'react';

/**
 * "Play it out": the position in front of you, against a bot, on your side of it. The same button
 * everywhere. Shows nothing when the game is already over there (a puzzle that ended in mate).
 */
export function PlayItOut({
  start = START_FEN,
  moves,
  side,
  from,
  label = 'Play it out',
  className,
}: {
  start?: string;
  /** Moves already on the board (an opening's, from the first move, so the review knows the opening). */
  moves?: string[];
  /** Your side; the side to move at `start` when left out. */
  side?: Side;
  from: PlayFrom;
  label?: string;
  className?: string;
}) {
  const { bot } = usePlayPrefs();
  const over = React.useMemo(() => boardOf({ start, moves: moves ?? [] }).isGameOver(), [start, moves]);
  if (over) return null;
  return (
    <Button
      variant="secondary"
      className={className}
      accessibilityHint={`Goes on from this position against ${bot.name}`}
      onPress={() => startPlay({ bot: bot.id, side: side ?? (start.split(' ')[1] as Side), start, moves, from })}>
      <Icon as={Swords} size={20} className="text-foreground" />
      <Text numberOfLines={1}>{label}</Text>
    </Button>
  );
}
