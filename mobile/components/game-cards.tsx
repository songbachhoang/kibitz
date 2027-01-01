import { Bar } from '@/components/bar';
import { MiniBoard } from '@/components/board/mini';
import { AccuracyRing } from '@/components/game-ui';
import type { Position } from '@/components/list';
import { gamePosition } from '@/lib/positions';
import { Raised } from '@/components/ui/raised';
import { Text } from '@/components/ui/text';
import type { MyGame } from '@/lib/my-games';
import { cn } from '@/lib/utils';
import { TITLE, variantName } from '@lib/chess960';
import { router } from 'expo-router';
import * as React from 'react';
import { View } from 'react-native';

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

/** Too short for its accuracy to say anything: over before move 8. */
const tooShort = (g: MyGame) => !/(^|\s)8\.(?!\d)/.test(g.pgn);

const open = (g: MyGame) => router.push({ pathname: '/game/[id]', params: { id: g.id } });

/** Won, lost or drawn, as a small letter in its colour. */
function Result({ game }: { game: MyGame }) {
  const o = game.outcome ? OUTCOME_STYLE[game.outcome] : undefined;
  if (!o) return null;
  return (
    <View className={cn('size-5 items-center justify-center rounded-md', o.className)}>
      <Text className={cn('text-[13px] font-black leading-4', o.text)}>{o.letter}</Text>
    </View>
  );
}

export function GameRow({ game }: { game: MyGame }) {
  const accuracy = game.side && !tooShort(game) ? game.summary?.accuracy[game.side] : undefined;
  const at = gamePosition(game);
  const kind = [capitalize(game.timeClass), variantName(game), game.source === 'matewise' && (game.from ?? 'Practice game'), ago(game.endTime)]
    .filter(Boolean)
    .join(' · ');
  return (
    <Raised onPress={() => open(game)} className="flex-row items-center gap-3 rounded-2xl bg-card p-2.5 pr-3.5">
      {at ? <MiniBoard {...at} size={64} /> : null}
      <View className="flex-1 gap-0.5">
        <View className="flex-row items-center gap-2">
          <Result game={game} />
          <Text className="flex-1 text-[16px] font-extrabold" numberOfLines={1}>
            {matchup(game)}
          </Text>
        </View>
        {game.opening ? (
          <Text className="text-[13px] text-muted-foreground" numberOfLines={1}>
            {game.opening}
          </Text>
        ) : null}
        <Text className="text-[13px] text-muted-foreground" numberOfLines={1}>
          {kind}
        </Text>
      </View>
      {accuracy != null ? (
        <AccuracyRing value={accuracy} size={44} />
      ) : (
        <Text className="text-[15px] font-extrabold text-primary">{game.summary ? 'Open' : 'Review'}</Text>
      )}
    </Raised>
  );
}

const CARD = 144;

/** A card for a row that scrolls sideways: a position, what it is, and how far you've got. */
export function BoardCard({
  position,
  title,
  detail,
  progress,
  corner,
  label,
  onPress,
}: {
  position?: Position;
  title: string;
  detail: string;
  progress?: number;
  /** Something over the board's corner. */
  corner?: React.ReactNode;
  label?: string;
  onPress: () => void;
}) {
  return (
    <Raised onPress={onPress} accessibilityLabel={label ?? `${title}, ${detail}`} style={{ width: CARD }} className="rounded-2xl bg-card">
      <View className="overflow-hidden rounded-t-2xl">
        {position ? <MiniBoard {...position} size={CARD} radius={0} /> : <View style={{ height: CARD }} className="bg-secondary" />}
        {corner ? <View className="absolute left-2 top-2">{corner}</View> : null}
        {/* Along the board's bottom edge, so cards with and without it line up. */}
        {progress ? (
          <View className="absolute inset-x-2 bottom-2 rounded-full bg-black/70 p-[3px]">
            <Bar value={progress} height={5} />
          </View>
        ) : null}
      </View>
      <View className="gap-0.5 px-3 py-2.5">
        <Text className="font-extrabold" numberOfLines={1}>
          {title}
        </Text>
        <Text className="text-[13px] text-muted-foreground" numberOfLines={1}>
          {detail}
        </Text>
      </View>
    </Raised>
  );
}

const RESULT = {
  win: { text: 'Won', bg: 'bg-primary', fg: 'text-primary-foreground' },
  loss: { text: 'Lost', bg: 'bg-destructive', fg: 'text-white' },
  draw: { text: 'Drew', bg: 'bg-secondary', fg: 'text-foreground' },
};

/** One of the latest games on Home: how it ended on the board. */
export function GameCard({ game }: { game: MyGame }) {
  const accuracy = game.side && !tooShort(game) ? game.summary?.accuracy[game.side] : undefined;
  const r = game.outcome && RESULT[game.outcome];
  const kind = game.variant ? TITLE : (capitalize(game.timeClass) ?? (game.source === 'matewise' ? 'Practice' : undefined));
  return (
    <BoardCard
      position={gamePosition(game)}
      title={matchup(game)}
      detail={[accuracy != null ? `${accuracy}% accuracy` : (kind ?? (game.summary ? 'Reviewed' : 'Not reviewed')), ago(game.endTime)].join(' · ')}
      label={`${matchup(game)}${r ? `, ${r.text.toLowerCase()}` : ''}, ${accuracy != null ? `${accuracy}% accuracy` : 'not reviewed'}`}
      onPress={() => open(game)}
      corner={
        r ? (
          <View className={cn('rounded-full px-2.5 py-0.5', r.bg)}>
            <Text className={cn('text-[13px] font-black', r.fg)}>{r.text}</Text>
          </View>
        ) : null
      }
    />
  );
}
