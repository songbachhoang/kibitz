import { AccuracyRing } from '@/components/game-ui';
import { Text } from '@/components/ui/text';
import type { MyGame } from '@/lib/my-games';
import { cn } from '@/lib/utils';
import { TITLE, variantName } from '@lib/chess960';
import { router } from 'expo-router';
import * as React from 'react';
import { Pressable, View } from 'react-native';

// One of your games (Chess.com, Lichess, or against a bot): a row for the Games list, a card for Home.

const OUTCOME_STYLE = {
  win: { letter: 'W', className: 'bg-primary/20', text: 'text-primary' },
  loss: { letter: 'L', className: 'bg-destructive/20', text: 'text-destructive' },
  draw: { letter: 'D', className: 'bg-secondary', text: 'text-muted-foreground' },
};

export const capitalize = (s?: string) => (s ? s[0].toUpperCase() + s.slice(1) : undefined);

/** "vs Name" for your games, "A vs B" when the side isn't known. */
export const matchup = (g: MyGame) => (g.side === 'w' ? `vs ${g.black}` : g.side === 'b' ? `vs ${g.white}` : `${g.white} vs ${g.black}`);

export function ago(t: number) {
  const m = Math.max(0, Math.round((Date.now() - t) / 60_000));
  if (m < 60) return `${m}m`;
  if (m < 48 * 60) return `${Math.round(m / 60)}h`;
  if (m < 14 * 24 * 60) return `${Math.round(m / 1440)}d`;
  return new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/** Your accuracy in your last ten reviewed games, oldest first. Bot games don't count: hints and take-backs help there. */
export const lastAccuracies = (games: MyGame[]) =>
  games
    .filter((g) => g.source !== 'matewise' && g.side && g.summary?.accuracy[g.side] != null)
    .slice(0, 10)
    .map((g) => g.summary!.accuracy[g.side!] as number)
    .reverse();

const open = (g: MyGame) => router.push({ pathname: '/game/[id]', params: { id: g.id } });

function Result({ game, size }: { game: MyGame; size: 'sm' | 'lg' }) {
  const o = game.outcome ? OUTCOME_STYLE[game.outcome] : undefined;
  return (
    <View className={cn('items-center justify-center', size === 'lg' ? 'size-11 rounded-xl' : 'size-9 rounded-[10px]', o?.className ?? 'bg-secondary')}>
      <Text className={cn('font-black', size === 'lg' ? 'text-lg' : 'text-base', o?.text ?? 'text-muted-foreground')}>{o?.letter ?? '·'}</Text>
    </View>
  );
}

export function GameRow({ game }: { game: MyGame }) {
  const accuracy = game.side && game.summary?.accuracy[game.side];
  const detail = [capitalize(game.timeClass), game.opening, variantName(game), game.source === 'matewise' && (game.from ?? 'Practice game'), ago(game.endTime)]
    .filter(Boolean)
    .join(' · ');
  return (
    <Pressable
      onPress={() => open(game)}
      className="flex-row items-center gap-3 rounded-2xl border-b-4 border-black/30 bg-card p-3 active:mt-[2px] active:border-b-2"
      accessibilityRole="button">
      <Result game={game} size="lg" />
      <View className="flex-1 gap-0.5">
        <Text className="font-extrabold" numberOfLines={1}>
          {matchup(game)}
        </Text>
        <Text className="text-xs text-muted-foreground" numberOfLines={1}>
          {detail}
        </Text>
      </View>
      {accuracy != null ? (
        <AccuracyRing value={accuracy} size={44} />
      ) : (
        <View className="rounded-full bg-primary/15 px-3 py-1.5">
          <Text className="text-sm font-extrabold text-primary">{game.summary ? 'Open' : 'Review'}</Text>
        </View>
      )}
    </Pressable>
  );
}

/** A small card for the row of latest games on Home. */
export function GameCard({ game }: { game: MyGame }) {
  const accuracy = game.side && game.summary?.accuracy[game.side];
  return (
    <Pressable
      onPress={() => open(game)}
      accessibilityRole="button"
      accessibilityLabel={`${matchup(game)}, ${accuracy != null ? `${accuracy}% accuracy` : 'not reviewed'}`}
      className="w-[136px] gap-2 rounded-2xl border-b-4 border-black/30 bg-card p-3 active:mt-[2px] active:border-b-2">
      <View className="flex-row items-start justify-between">
        <Result game={game} size="sm" />
        {accuracy != null ? <AccuracyRing value={accuracy} size={36} stroke={4} /> : null}
      </View>
      <View className="gap-0.5">
        <Text className="font-extrabold" numberOfLines={1}>
          {matchup(game)}
        </Text>
        <Text className="text-xs text-muted-foreground" numberOfLines={1}>
          {[game.variant ? TITLE : (capitalize(game.timeClass) ?? (game.source === 'matewise' ? 'Practice' : undefined)), ago(game.endTime)]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      </View>
      {accuracy == null ? <Text className="text-sm font-extrabold text-primary">{game.summary ? 'Open' : 'Review'} ›</Text> : null}
    </Pressable>
  );
}
