import { Bar } from '@/components/bar';
import { Panel } from '@/components/ui/raised';
import { Text } from '@/components/ui/text';
import { THEME, TONE } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { useWeek, type WeekPlan } from '@/lib/week';
import { focusText, GOAL_TONE, type GoalKind } from '@lib/week';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { BookOpen, CalendarCheck, Check, Crown, GraduationCap, RotateCcw, Search, Sparkles, Target, type LucideIcon } from 'lucide-react-native';
import * as React from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

// The week's plan: what to work on, and the goals with how far each has got.

const night = THEME.dark;
const ICON: Record<GoalKind, LucideIcon> = {
  theme: Target,
  easy: Sparkles,
  steps: GraduationCap,
  reviews: Search,
  mistakes: RotateCcw,
  opening: BookOpen,
  endgame: Crown,
  mate: Crown,
  days: CalendarCheck,
};

/** The goals as rows. `onOpen`: each opens where it's worked on. `fixed`: for a picture, one text size. */
export function WeekGoals({ week, onOpen, fixed }: { week: WeekPlan; onOpen?: (kind: GoalKind) => void; fixed?: boolean }) {
  return (
    <View>
      {week.goals.map((g, i) => {
        const I = g.done ? Check : ICON[g.kind];
        const color = TONE[GOAL_TONE[g.kind]];
        return (
          <Pressable
            key={g.kind}
            disabled={!onOpen}
            onPress={() => onOpen?.(g.kind)}
            accessible
            accessibilityRole={onOpen ? 'button' : undefined}
            accessibilityLabel={`${g.title}, ${g.done ? 'done' : `${g.count} of ${g.target}`}`}
            className={cn('flex-row items-center gap-3 py-2.5 active:opacity-70', i > 0 && 'border-t border-white/10')}>
            <View style={{ backgroundColor: g.done ? night.gold : color }} className="size-8 items-center justify-center rounded-[10px]">
              <I size={16} color="#0b1020" strokeWidth={2.6} />
            </View>
            <View className="flex-1 gap-1.5">
              <View className="flex-row items-baseline justify-between gap-2">
                <Text allowFontScaling={!fixed} className={cn('flex-1 text-[15px] font-bold', g.done && 'text-muted-foreground')} numberOfLines={2}>
                  {g.title}
                </Text>
                <Text allowFontScaling={!fixed} className="text-xs font-bold tabular-nums text-muted-foreground">
                  {g.done ? 'Done' : `${g.count} of ${g.target}`}
                </Text>
              </View>
              <Bar value={g.count / g.target} color={g.done ? night.gold : color} height={7} />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const SHORT: Record<GoalKind, string> = {
  theme: 'Puzzles',
  easy: 'Puzzles',
  steps: 'Lesson',
  reviews: 'Review',
  mistakes: 'Mistakes',
  opening: 'Opening',
  endgame: 'Endgame',
  mate: 'Checkmate',
  days: 'Days',
};

/** How far a goal has got, round its icon. */
function Ring({ value, color, children }: { value: number; color: string; children: React.ReactNode }) {
  const size = 52;
  const r = (size - 5) / 2;
  const round = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size }} className="items-center justify-center">
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.1)" strokeWidth={5} fill="none" />
        {value > 0 && (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={color}
            strokeWidth={5}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={[Math.min(1, value) * round, round]}
          />
        )}
      </Svg>
      {children}
    </View>
  );
}

export function WeekCard() {
  const week = useWeek();
  if (!week.goals.length) return null;
  const all = week.done === week.goals.length;
  const open = (kind: GoalKind) => {
    const href = week.links[kind];
    if (!href) return;
    Haptics.selectionAsync().catch(() => undefined);
    router.push(href);
  };
  return (
    <Panel className="gap-4 rounded-3xl p-4">
      <View className="gap-1">
        <View className="flex-row items-baseline justify-between">
          <Text className="text-[19px] font-black tracking-tight" accessibilityRole="header">
            {all ? 'Week complete' : 'This week'}
          </Text>
          <Text className="text-xs font-bold text-muted-foreground">
            {all ? 'New goals on Monday' : week.daysLeft === 1 ? 'Last day' : `${week.daysLeft} days left`}
          </Text>
        </View>
        <Text className="text-[15px] leading-5 text-muted-foreground">Your habit: {focusText(week.focus).title}</Text>
      </View>
      <View className="flex-row justify-between">
        {week.goals.map((g) => {
          const I = g.done ? Check : ICON[g.kind];
          const color = g.done ? night.gold : TONE[GOAL_TONE[g.kind]];
          return (
            <Pressable
              key={g.kind}
              onPress={() => open(g.kind)}
              accessibilityRole="button"
              accessibilityLabel={`${g.title}, ${g.done ? 'done' : `${g.count} of ${g.target}`}`}
              className="flex-1 items-center gap-1.5 active:opacity-70">
              <Ring value={g.count / g.target} color={color}>
                <I size={20} color={color} strokeWidth={2.6} />
              </Ring>
              <Text className={cn('text-[13px] font-extrabold', g.done ? 'text-gold' : 'text-muted-foreground')}>{SHORT[g.kind]}</Text>
            </Pressable>
          );
        })}
      </View>
    </Panel>
  );
}
