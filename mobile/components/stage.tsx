import { Bar } from '@/components/bar';
import { CoachTile } from '@/components/coach';
import { PIECE_IMAGE } from '@/components/board/pieces';
import { Stars } from '@/components/game-ui';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { pop, takePlace } from '@/lib/motion';
import { play } from '@/lib/sound';
import { BOARD_COLORS } from '@/lib/theme';
import { cn } from '@/lib/utils';
import type { Side } from '@lib/types';
import { router } from 'expo-router';
import { BookOpen, X, type LucideIcon } from 'lucide-react-native';
import * as React from 'react';
import { Image, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, FadeOut, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// The frame around everything you solve on a board: a way out and how far you are at the top, what's
// asked, the board as large as it goes, and what you can do under your thumb. An answer slides up from
// the bottom, always with its reason and the way on, in the same place.

const TOP = 52;
const PROMPT = 92;
const PANEL = 124;

/** How big the board can be with everything else on the screen. */
export function useStageBoard(panel = PANEL) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const room = height - insets.top - Math.max(insets.bottom, 12) - TOP - PROMPT - panel;
  return Math.floor(Math.max(240, Math.min(width - 16, room, 640)) / 8) * 8;
}

/** On a tall phone, some of the room left over goes above the question, so it isn't all under the board. */
function useLift() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const spare = height - insets.top - Math.max(insets.bottom, 12) - TOP - PROMPT - PANEL - Math.min(width - 16, 640);
  return Math.round(Math.max(0, Math.min(40, spare * 0.28)));
}

/** The top bar and the space under it. */
export function Stage({
  done,
  total,
  count,
  title,
  right,
  children,
}: {
  done?: number;
  total?: number;
  /** Instead of "3/10". */
  count?: string;
  /** Instead of a bar, where there's no run to count. */
  title?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View style={{ height: TOP }} className="flex-row items-center gap-2 pl-2 pr-4">
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Close"
          className="size-11 items-center justify-center rounded-full active:bg-secondary">
          <X size={26} strokeWidth={2.75} color="#8d97ae" />
        </Pressable>
        {total ? (
          <Bar value={(done ?? 0) / total} height={14} className="flex-1" label={`${done ?? 0} of ${total} done`} />
        ) : (
          <Text className="flex-1 pr-11 text-center text-[17px] font-black" numberOfLines={1}>
            {title}
          </Text>
        )}
        {count || total ? (
          <Text className="min-w-10 text-right text-[15px] font-extrabold tabular-nums text-muted-foreground">
            {count ?? `${Math.min((done ?? 0) + 1, total!)}/${total}`}
          </Text>
        ) : null}
        {right}
      </View>
      {children}
    </View>
  );
}

/** What's asked, with a king in the colour you play. */
export function Prompt({ side, eyebrow, title, children }: { side?: Side; eyebrow?: string; title: string; children?: React.ReactNode }) {
  return (
    <View className="flex-row items-center gap-3 px-4" style={{ minHeight: PROMPT - 12 }}>
      {side ? (
        <View
          style={{ backgroundColor: side === 'w' ? BOARD_COLORS.black : BOARD_COLORS.white, borderCurve: 'continuous' }}
          className="size-[52px] items-center justify-center rounded-2xl">
          <Image
            source={PIECE_IMAGE[`${side}k`]}
            style={{ width: 44, height: 44 }}
            fadeDuration={0}
            accessibilityLabel={side === 'w' ? 'You play White' : 'You play Black'}
          />
        </View>
      ) : null}
      <View className="flex-1 gap-0.5">
        {eyebrow ? (
          <Text className="text-[13px] font-bold text-muted-foreground" numberOfLines={1}>
            {eyebrow}
          </Text>
        ) : null}
        <Text className="text-[22px] font-black leading-[27px] tracking-tight" accessibilityRole="header">
          {title.replace(/\.$/, '')}
        </Text>
        {typeof children === 'string' ? <Text className="text-[15px] leading-5 text-muted-foreground">{children}</Text> : children}
      </View>
    </View>
  );
}

export type Said = { text: string; tone?: 'wrong' | 'hint' | 'right' };

/** One thing to solve: what's asked, its board, and either what you can do or how it went. Key it by the thing. */
export function StageBody({
  still,
  prompt,
  board,
  say,
  actions,
  sheet,
  below,
  reads,
  scroll,
}: {
  scroll?: React.Ref<ScrollView>;
  /** The first one is simply there; the next ones slide in. */
  still?: boolean;
  prompt: React.ReactNode;
  board: React.ReactNode;
  /** Null where the page below says it instead. */
  say?: Said | null;
  actions?: React.ReactNode;
  sheet?: React.ReactNode;
  below?: React.ReactNode;
  /** There will be something to read under it: the board keeps to the top throughout. */
  reads?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const lift = useLift();
  return (
    <>
      <ScrollView
        ref={scroll}
        className="flex-1"
        style={{ paddingTop: reads ? 0 : lift }}
        contentContainerClassName="pb-4"
        alwaysBounceVertical={!!below}
        showsVerticalScrollIndicator={false}>
        <Animated.View entering={still ? undefined : takePlace} className="gap-3">
          {prompt}
          <View className="items-center">{board}</View>
          {sheet || say === null ? null : (
            <View className="px-4">
              <Say said={say} />
            </View>
          )}
        </Animated.View>
        {below ? (
          <Animated.View entering={FadeInDown.delay(60).duration(260)} className="px-4 pt-5">
            {below}
          </Animated.View>
        ) : null}
      </ScrollView>
      {sheet || (
        // Still there while the answer comes up over them.
        <Animated.View exiting={FadeOut.duration(200)} className="gap-3 px-4 pt-2" style={{ paddingBottom: Math.max(insets.bottom, 12) }}>
          {/* What's under the buttons fades out before it gets to them. */}
          {below ? <View pointerEvents="none" style={FADE} /> : null}
          {actions}
        </Animated.View>
      )}
    </>
  );
}

const FADE = {
  position: 'absolute',
  left: 0,
  right: 0,
  top: -28,
  height: 28,
  experimental_backgroundImage: 'linear-gradient(to bottom, rgba(14,19,32,0), rgba(14,19,32,1))',
} as const;

/** A line under the board: what was wrong, a hint, what to do now. */
export function Say({ said }: { said?: Said }) {
  return (
    <View className="min-h-11 justify-center">
      {said ? (
        <Animated.View
          key={said.text}
          entering={FadeIn.duration(140)}
          accessibilityLiveRegion="polite"
          className={cn('self-center rounded-2xl px-4 py-2.5', said.tone && SAY[said.tone].bg)}>
          <Text className={cn('text-center text-[15px] font-bold leading-5', said.tone ? SAY[said.tone].text : 'text-muted-foreground')}>{said.text}</Text>
        </Animated.View>
      ) : null}
    </View>
  );
}
const SAY = {
  wrong: { bg: 'bg-[#3b1c28]', text: 'text-[#ff9aa0]' },
  hint: { bg: 'bg-[#3a2f18]', text: 'text-gold' },
  right: { bg: 'bg-[#143328]', text: 'text-primary' },
};

type Control = { label: string; icon: LucideIcon; off?: boolean; onPress: () => void };

/** What you can do while solving, in a row under the board. */
export function Controls({ items }: { items: Control[] }) {
  return (
    <View className="flex-row gap-2.5">
      {items.map((c) => (
        <Button key={c.label} variant="secondary" className="flex-1 px-2" disabled={c.off} onPress={c.onPress}>
          <c.icon size={19} strokeWidth={2.5} color="#c3cbdd" />
          <Text className="text-[15px]">{c.label}</Text>
        </Button>
      ))}
    </View>
  );
}

const LOOK = {
  'first-try': { bg: '#3a2f18', text: 'text-gold', title: 'First try!', button: 'gold' },
  solved: { bg: '#143328', text: 'text-primary', title: 'You found it', button: 'default' },
  revealed: { bg: '#1c2438', text: 'text-foreground', title: 'Here’s the answer', button: 'default' },
  wrong: { bg: '#3b1c28', text: 'text-[#ff9aa0]', title: 'Not this time', button: 'default' },
} as const;
export type SheetLook = keyof typeof LOOK;

/** How it went, why, and the way on. Slides up over the controls. */
export function ResultSheet({
  grade,
  title,
  note,
  face,
  next = 'Next',
  onNext,
  extra,
  children,
}: {
  grade: SheetLook;
  title?: string;
  note?: string;
  /** Someone other than the coach. */
  face?: React.ReactNode;
  next?: string;
  onNext: () => void;
  /** A second button, beside the way on. */
  extra?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const look = LOOK[grade];
  return (
    <Animated.View
      entering={SlideInDown.delay(60).duration(300).easing(Easing.out(Easing.cubic))}
      style={{
        backgroundColor: look.bg,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        borderCurve: 'continuous',
        maxHeight: height * 0.56,
        paddingBottom: Math.max(insets.bottom, 14),
      }}
      accessibilityLiveRegion="polite"
      className="gap-3.5 pt-4">
      <ScrollView className="shrink grow-0" contentContainerClassName="gap-3 px-4" alwaysBounceVertical={false}>
        <View className="flex-row gap-3">
          <Animated.View entering={pop(240)}>
            {face ?? <CoachTile size={48} color={grade === 'first-try' ? '#ffc83d' : grade === 'solved' ? '#2ed17a' : '#7b93c4'} />}
          </Animated.View>
          <View className="flex-1 justify-center gap-0.5">
            <Text className={cn('text-[20px] font-black leading-6', look.text)}>{title ?? look.title}</Text>
            {note ? <Text className="text-[15px] leading-[21px]">{note}</Text> : null}
          </View>
        </View>
        {children}
      </ScrollView>
      <View className="flex-row gap-3 px-4">
        {extra ? <View className="flex-1">{extra}</View> : null}
        <Button variant={look.button} className="flex-1" onPress={onNext}>
          <Text>{next}</Text>
        </Button>
      </View>
    </Animated.View>
  );
}

/** The end of something, filling the screen: the coach, what you did, and where to next. */
export function End({
  gold,
  title,
  body,
  children,
  buttons,
}: {
  gold?: boolean;
  title: string;
  body: string;
  children?: React.ReactNode;
  buttons: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  React.useEffect(() => play('done'), []);
  return (
    <View className="flex-1 bg-background px-5" style={{ paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 14) }}>
      <View className="flex-1 items-center justify-center gap-6">
        <Animated.View entering={pop()}>
          <CoachTile size={144} color={gold ? '#ffc83d' : '#2dd4bf'} />
        </Animated.View>
        <View className="items-center gap-2">
          <Text className="text-center text-[32px] font-black leading-9 tracking-tight" accessibilityRole="header">
            {title}
          </Text>
          <Text className="px-2 text-center text-[17px] leading-6 text-muted-foreground">{body}</Text>
        </View>
        {children}
      </View>
      <View className="gap-3">{buttons}</View>
    </View>
  );
}

/** The end of a run: how many you got, what happens to the rest, and one more round. */
export function RunEnd({
  right,
  total,
  title,
  body,
  again,
  onAgain,
}: {
  right: number;
  total: number;
  title: string;
  body: string;
  again?: string;
  onAgain?: () => void;
}) {
  return (
    <End
      gold={right === total}
      title={title}
      body={body}
      buttons={
        <>
          {again ? (
            <Button onPress={onAgain}>
              <Text>{again}</Text>
            </Button>
          ) : null}
          <Button variant={again ? 'secondary' : 'default'} onPress={() => router.back()}>
            <Text>Done</Text>
          </Button>
        </>
      }>
      <View className="flex-row flex-wrap justify-center gap-2" accessible accessibilityLabel={`${right} of ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <Animated.View key={i} entering={pop(350 + i * 60)} className={cn('size-5 rounded-full', i < right ? 'bg-gold' : 'bg-secondary')} />
        ))}
      </View>
    </End>
  );
}

/** The end of a lesson, with its stars when it counts moves. */
export function LessonEnd({
  title,
  body,
  stars,
  next,
  onNext,
  onAgain,
}: {
  title: string;
  body: string;
  stars?: number;
  next: string;
  onNext: () => void;
  onAgain: () => void;
}) {
  return (
    <End
      gold={stars === 3}
      title={title}
      body={body}
      buttons={
        <>
          <Button onPress={onNext}>
            <Text>{next}</Text>
          </Button>
          <Button variant="secondary" onPress={onAgain}>
            <Text>Do it again</Text>
          </Button>
        </>
      }>
      {stars ? <Stars count={stars} size={44} pop /> : null}
    </End>
  );
}

/** Nothing here: said in the middle, with the way back. */
export function StageEmpty({ children }: { children: string }) {
  return (
    <Stage>
      <View className="flex-1 items-center justify-center gap-5 p-8">
        <Text className="text-center text-[17px] leading-6 text-muted-foreground">{children}</Text>
        <Button variant="secondary" onPress={() => router.back()}>
          <Text>Go back</Text>
        </Button>
      </View>
    </Stage>
  );
}

/** To the idea behind it, from a result. */
export function ReadMore({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" hitSlop={8} className="flex-row items-center gap-1.5 self-start active:opacity-60">
      <BookOpen size={17} strokeWidth={2.5} color="#c3cbdd" />
      <Text className="text-[15px] font-extrabold text-foreground/80">Read: {title}</Text>
    </Pressable>
  );
}
