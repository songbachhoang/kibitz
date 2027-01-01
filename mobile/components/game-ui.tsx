import { Bar } from '@/components/bar';
import type { PieceCode } from '@/components/board/geometry';
import { PieceTile } from '@/components/piece-tile';
import { Panel, Raised } from '@/components/ui/raised';
import { Text } from '@/components/ui/text';
import { pop } from '@/lib/motion';
import { MOVE_COLOR, MOVE_GLYPH } from '@/lib/move-badge';
import { useStreak } from '@/lib/streak';
import { THEME } from '@/lib/theme';
import { cn } from '@/lib/utils';
import type { MoveReview } from '@lib/types';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Flame, Settings, Star } from 'lucide-react-native';
import * as React from 'react';
import { Platform, Pressable, View, type PressableProps } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withDelay, withTiming, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

// Small pieces that give the app its game feel, shared by the tab screens and the review.

const night = THEME.dark;

/** Big rounded title for a tab screen (tabs have no navigation bar), with actions on the right. */
/** The top of a tab: the title, then your streak and settings, always in the same places. */
export function ScreenHeader({ title, extra, bare }: { title: string; extra?: React.ReactNode; bare?: boolean }) {
  const insets = useSafeAreaInsets();
  // On iOS the scroll view's automatic inset already clears the status bar; Android needs it here.
  return (
    <View style={{ paddingTop: (Platform.OS === 'ios' ? 0 : insets.top) + 8 }} className="flex-row items-center justify-between gap-3 pb-3">
      <View className="flex-1 gap-0.5">
        <Text
          className="text-[34px] font-black leading-[40px] tracking-tight"
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}>
          {title}
        </Text>
      </View>
      {bare ? null : (
        <View className="flex-row items-center gap-2">
          {extra}
          <StreakPill onPress={() => router.push('/you')} />
          <IconButton onPress={() => router.push('/settings')} accessibilityLabel="Settings">
            <Settings size={18} color={THEME.dark.foreground} />
          </IconButton>
        </View>
      )}
    </View>
  );
}

/** A round icon button for headers. */
export function IconButton({ children, className, onPress, ...props }: PressableProps & { children: React.ReactNode; className?: string }) {
  return (
    <Pressable
      hitSlop={6}
      onPress={(e) => {
        Haptics.selectionAsync().catch(() => undefined);
        onPress?.(e);
      }}
      className={cn('size-10 items-center justify-center rounded-full bg-secondary active:opacity-70', className)}
      {...props}>
      {children}
    </Pressable>
  );
}

/** The day streak: a flame and the count, gold once today counts. */
export function StreakPill({ onPress }: { onPress?: () => void }) {
  const streak = useStreak();
  const lit = streak.today && streak.count > 0;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${streak.count} day streak${lit ? '' : ', not yet today'}`}
      className="h-10 flex-row items-center gap-1 rounded-full bg-secondary px-3 active:opacity-70">
      <Flame size={18} color={lit ? night.gold : night.mutedForeground} fill={lit ? night.gold : 'transparent'} />
      <Text className={cn('font-extrabold tabular-nums', lit ? 'text-gold' : 'text-muted-foreground')}>{streak.count}</Text>
    </Pressable>
  );
}

/** Stars won out of three, gold for the ones you have. `pop` brings them in one by one. */
export function Stars({ count, size = 16, pop }: { count: number; size?: number; pop?: boolean }) {
  return (
    <View className="flex-row gap-0.5" accessible accessibilityRole="image" accessibilityLabel={`${count} of 3 stars`}>
      {[0, 1, 2].map((i) => (
        <Animated.View key={i} entering={pop && i < count ? ZoomIn.delay(150 + i * 180) : undefined}>
          <Star size={size} color={i < count ? night.gold : night.mutedForeground} fill={i < count ? night.gold : 'transparent'} />
        </Animated.View>
      ))}
    </View>
  );
}

/** A move label as a coloured circle with its chess sign (??, ?, ?!, !, !!, ★). */
export function MoveIcon({ cls, size = 22 }: { cls: MoveReview['cls']; size?: number }) {
  const glyph = MOVE_GLYPH[cls];
  return (
    <View
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: MOVE_COLOR[cls] }}
      className="items-center justify-center"
      accessibilityElementsHidden
      importantForAccessibility="no">
      <Text style={{ fontSize: size * (glyph.length > 1 ? 0.42 : 0.55), lineHeight: size * 0.62 }} className="font-black text-[#0b1020]">
        {glyph}
      </Text>
    </View>
  );
}

// For Lichess's way of counting, where most games land between 60 and 90 and one bad blunder costs a lot.
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const accuracyColor = (value: number) => (value >= 80 ? night.primary : value >= 60 ? night.gold : '#ff8a3d');

/** Accuracy as a ring that fills up, with the number in the middle. */
/** `fills`: the ring runs round to its value as it arrives. */
export function AccuracyRing({ value, size = 48, stroke = 5, fills }: { value: number; size?: number; stroke?: number; fills?: boolean }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const color = accuracyColor(value);
  const part = Math.max(0, Math.min(100, value)) / 100;
  const at = useSharedValue(fills ? 0 : 1);
  React.useEffect(() => {
    if (fills) at.value = withDelay(320, withTiming(1, { duration: 800, easing: Easing.out(Easing.cubic) }));
  }, [fills, at]);
  // No dot where the round end of an empty ring would be.
  const run = useAnimatedProps(() => ({ strokeDasharray: [c * part * at.value, c], strokeOpacity: at.value > 0 ? 1 : 0 }));
  return (
    <View style={{ width: size, height: size }} className="items-center justify-center" accessibilityLabel={`${value}% accuracy`}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={night.secondary} strokeWidth={stroke} fill="none" />
        <AnimatedCircle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" animatedProps={run} />
      </Svg>
      <Text style={{ fontSize: size * 0.3 }} className="font-black tabular-nums">
        {value}
      </Text>
    </View>
  );
}

/** Over the buttons at the foot of a screen: what scrolls under them fades out. */
export const FADE = {
  position: 'absolute',
  left: 0,
  right: 0,
  top: -28,
  height: 28,
  experimental_backgroundImage: 'linear-gradient(to bottom, rgba(14,19,32,0), rgba(14,19,32,1))',
} as const;

/** Buttons kept at the bottom of the screen, clear of the home indicator. */
export function Footer({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingBottom: Math.max(insets.bottom, 12) }} className="flex-row gap-3 bg-background px-4 pt-2">
      <View pointerEvents="none" style={FADE} />
      {children}
    </View>
  );
}

/** Heading over a group of cards. */
export function SectionTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <Text className={cn('mt-2 text-[19px] font-black leading-6 tracking-tight', className)} accessibilityRole="header">
      {children}
    </Text>
  );
}

/** A quiet line over a title: whose game, which set. */
export function Eyebrow({ children, className, ...props }: React.ComponentProps<typeof Text>) {
  return (
    <Text className={cn('text-[13px] font-bold text-muted-foreground', className)} {...props}>
      {children}
    </Text>
  );
}

/** A card with a piece on a coloured tile, for menus of things to do. */
export function Tile({
  title,
  detail,
  piece,
  color,
  onPress,
  badge,
}: {
  title: string;
  detail?: string;
  piece: PieceCode;
  color: string;
  onPress: () => void;
  badge?: string;
}) {
  return (
    <Raised onPress={onPress} accessibilityLabel={[title, detail, badge].filter(Boolean).join(', ')} className="flex-1 gap-2.5 rounded-2xl bg-card p-3.5">
      <View className="flex-row items-start justify-between">
        <PieceTile piece={piece} color={color} size={48} />
        {badge ? (
          <View className="rounded-full bg-gold px-2 py-0.5">
            <Text className="text-xs font-black text-[#2b1d00]">{badge}</Text>
          </View>
        ) : null}
      </View>
      <View className="gap-0.5">
        <Text className="font-extrabold" numberOfLines={1}>
          {title}
        </Text>
        {detail ? (
          <Text className="text-xs text-muted-foreground" numberOfLines={2}>
            {detail}
          </Text>
        ) : null}
      </View>
    </Raised>
  );
}

/** A row in a list of levels: a coloured badge, the title, a progress bar and the count. */
export function LevelRow({
  title,
  done,
  total,
  color,
  glyph,
  onPress,
  first,
}: {
  title: string;
  done: number;
  total: number;
  color: string;
  glyph: string;
  onPress: () => void;
  first?: boolean;
}) {
  const complete = done >= total;
  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => undefined);
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${done} of ${total}`}
      className={cn('flex-row items-center gap-3 px-4 py-3 active:bg-secondary', !first && 'border-t border-border')}>
      <View style={{ backgroundColor: complete ? night.gold : color }} className="size-10 items-center justify-center rounded-xl">
        <Text className="text-base font-black text-[#0b1020]">{complete ? '★' : glyph}</Text>
      </View>
      <View className="flex-1 gap-1.5">
        <View className="flex-row items-baseline justify-between gap-2">
          <Text className="flex-1 font-bold" numberOfLines={1}>
            {title}
          </Text>
          <Text className="text-xs font-bold tabular-nums text-muted-foreground">
            {done}/{total}
          </Text>
        </View>
        <Bar value={done / total} color={complete ? night.gold : color} />
      </View>
    </Pressable>
  );
}

/** Accuracy per game as bars, coloured like the ring. */
export function AccuracyBars({ values }: { values: number[] }) {
  return (
    <View className="h-16 flex-row items-end gap-1.5">
      {/* Ten slots, so two games don't fill the card; heights from 20% accuracy up, where games differ. */}
      {Array.from({ length: 10 }, (_, i) => values[i]).map((v, i) =>
        v == null ? (
          <View key={i} className="h-2 flex-1 rounded-md bg-secondary" />
        ) : (
          <View key={i} style={{ height: `${Math.max(10, ((v - 20) / 80) * 100)}%`, backgroundColor: accuracyColor(v) }} className="flex-1 rounded-md" />
        )
      )}
    </View>
  );
}

/** Colours to cycle through for lists of levels. */
export const LEVEL_COLORS = ['#2ed17a', '#5b8cff', '#ff8a3d', '#8b5cf6', '#2dd4bf', '#f5c542', '#ff4d57', '#c9a66b'];

/** How a puzzle went, as a banner that pops in: gold for first try, green when found, plain when shown. */
export function ResultBanner({ grade, title, children }: { grade: 'first-try' | 'solved' | 'revealed'; title?: string; children?: React.ReactNode }) {
  const look = (
    {
      'first-try': { tone: 'gold', text: 'text-gold', title: 'First try!', icon: '★' },
      solved: { tone: 'primary', text: 'text-primary', title: 'Found it', icon: '✓' },
      revealed: { tone: 'card', text: 'text-foreground', title: 'Here’s the answer', icon: '→' },
    } as const
  )[grade];
  return (
    <Animated.View entering={pop()}>
      <Panel tone={look.tone} className="flex-row items-center gap-3 rounded-2xl px-4 py-3">
        <Text className={cn('text-2xl font-black', look.text)}>{look.icon}</Text>
        <View className="flex-1 gap-0.5">
          <Text className={cn('text-lg font-black', look.text)}>{title ?? look.title}</Text>
          {children}
        </View>
      </Panel>
    </Animated.View>
  );
}

/** A thick progress bar for a run of puzzles or steps. */
export function RunBar({ done, total }: { done: number; total: number }) {
  return <Bar value={total ? done / total : 0} height={12} label={`${done} of ${total} done`} />;
}

/** A small pill for how a puzzle went, in the grade's colour. */
export function GradeBadge({ grade, children }: { grade: 'first-try' | 'solved' | 'revealed'; children: React.ReactNode }) {
  const look = { 'first-try': 'bg-gold text-[#2b1d00]', solved: 'bg-primary text-primary-foreground', revealed: 'bg-secondary text-foreground' }[grade];
  return (
    <View className={cn('rounded-full px-2.5 py-1', look.split(' ')[0])}>
      <Text className={cn('text-xs font-black', look.split(' ')[1])}>{children}</Text>
    </View>
  );
}
