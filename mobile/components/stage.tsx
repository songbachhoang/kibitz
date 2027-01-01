import { Bar } from '@/components/bar';
import { CoachSays, CoachTile } from '@/components/coach';
import { PIECE_IMAGE } from '@/components/board/pieces';
import { FADE, Stars } from '@/components/game-ui';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { comeUp, pop, settle, stay } from '@/lib/motion';
import { play } from '@/lib/sound';
import { BOARD_COLORS } from '@/lib/theme';
import { cn } from '@/lib/utils';
import type { Side } from '@lib/types';
import type { PieceSymbol } from 'chess.js';
import { router } from 'expo-router';
import { BookOpen, X, type LucideIcon } from 'lucide-react-native';
import * as React from 'react';
import { Image, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, FadeOut, LayoutAnimationConfig, LinearTransition, SlideInDown, SlideOutDown } from 'react-native-reanimated';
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

/** Whether something was on this stage before: then the next thing takes its place instead of just being there. */
const Used = React.createContext<{ before: () => boolean; now: () => void } | null>(null);

/** The top bar and the space under it. */
export function Stage({
  follows = false,
  done,
  total,
  count,
  title,
  right,
  children,
}: {
  /** It takes the place of another stage, or of the end of the last run. */
  follows?: boolean;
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
  const [used] = React.useState(() => {
    let before = false;
    return { before: () => before, now: () => void (before = true) };
  });
  return (
    <Animated.View entering={follows ? comeUp : undefined} exiting={stay} className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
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
      <Used value={used}>{children}</Used>
    </Animated.View>
  );
}

/** What's asked, with a king in the colour you play. */
export function Prompt({
  side,
  piece = 'k',
  eyebrow,
  title,
  right,
  children,
}: {
  side?: Side;
  /** The piece it's about, instead of the king. */
  piece?: PieceSymbol;
  eyebrow?: string;
  title: string;
  right?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    // The same height for a question and its answer, whatever they say: the board stays where it is.
    <View className="flex-row items-center gap-3 px-4" style={{ minHeight: PROMPT - 8 }}>
      {side ? (
        <View
          style={{ backgroundColor: side === 'w' ? BOARD_COLORS.black : BOARD_COLORS.white, borderCurve: 'continuous' }}
          className="size-[52px] items-center justify-center rounded-2xl">
          <Image
            source={PIECE_IMAGE[`${side}${piece}`]}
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
        <Text
          className="text-[22px] font-black leading-[27px] tracking-tight"
          accessibilityRole="header"
          numberOfLines={children ? 1 : 2}
          adjustsFontSizeToFit
          minimumFontScale={0.7}>
          {title.replace(/\.$/, '')}
        </Text>
        {typeof children === 'string' ? <Text className="text-[15px] leading-5 text-muted-foreground">{children}</Text> : children}
      </View>
      {right}
    </View>
  );
}

export type Said = { text: string; tone?: 'wrong' | 'hint' | 'right' };

/** What's under the coach moves with what he says. */
const GLIDE = LinearTransition.duration(200).easing(Easing.out(Easing.cubic));

/** One thing to solve: what's asked, its board, and either what you can do or how it went. Key it by the thing. */
export function StageBody({
  prompt,
  board,
  say,
  actions,
  sheet,
  below,
  scroll,
  change,
}: {
  scroll?: React.Ref<ScrollView>;
  /** Where the step turns into its answer without a sheet: a new value fades in the new heading and buttons. */
  change?: string;
  prompt: React.ReactNode;
  board: React.ReactNode;
  /** Null where the page below says it instead. */
  say?: Said | null;
  actions?: React.ReactNode;
  sheet?: React.ReactNode;
  below?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const used = React.use(Used);
  const [arrives] = React.useState(() => (used?.before() ? comeUp : undefined));
  React.useEffect(() => used?.now(), [used]);
  const [covered, setCovered] = React.useState(0);
  return (
    // Nothing slides: the board is where it was.
    <Animated.View entering={arrives} exiting={stay} className="flex-1 bg-background">
      <ScrollView ref={scroll} className="flex-1" contentContainerStyle={{ paddingBottom: 16 + (sheet ? covered : 0) }} alwaysBounceVertical={false} showsVerticalScrollIndicator={false}>
        <View className="gap-3">
          <Change to={change}>{prompt}</Change>
          <View className="items-center">{board}</View>
          {say === null || (sheet && !below) ? null : (
            <View className="px-4 pt-2">
              {/* Under a sheet it only keeps the place of what's below. */}
              <Say said={sheet ? undefined : say} />
            </View>
          )}
        </View>
        {/* Fades in when it comes later; what's here from the start is simply there. */}
        <LayoutAnimationConfig skipEntering>
          {below ? (
            <Animated.View entering={FadeInDown.delay(60).duration(260)} layout={GLIDE} className="px-4 pt-5">
              {below}
            </Animated.View>
          ) : null}
        </LayoutAnimationConfig>
      </ScrollView>
      <LayoutAnimationConfig skipEntering>
        {sheet ? (
          // Over the page, not under it: taking its space would cut the board off before it's there. What it
          // covers can be scrolled up from behind it.
          <View className="absolute inset-x-0 bottom-0" onLayout={(e) => setCovered(e.nativeEvent.layout.height)}>
            {sheet}
          </View>
        ) : (
          // Still there while the answer comes up over them; back once it has gone down again.
          <Animated.View entering={FadeIn.delay(170).duration(180)} exiting={FadeOut.duration(200)} className="gap-3 bg-background px-4 pt-2" style={{ paddingBottom: Math.max(insets.bottom, 12) }}>
            {/* What's under the buttons fades out before it gets to them. */}
            {below ? <View pointerEvents="none" style={FADE} /> : null}
            <Change to={change}>{actions}</Change>
          </Animated.View>
        )}
      </LayoutAnimationConfig>
    </Animated.View>
  );
}

/** What's new fades in over what was there, which stays until it's covered. */
function Change({ to, children }: { to?: string; children: React.ReactNode }) {
  if (!to) return children;
  return (
    <LayoutAnimationConfig skipEntering>
      <Animated.View key={to} entering={comeUp} exiting={stay} className="bg-background">
        {children}
      </Animated.View>
    </LayoutAnimationConfig>
  );
}

/** The coach under the board: the idea, a hint, what was wrong. */
export function Say({ said }: { said?: Said }) {
  if (!said) return <View className="min-h-11" />;
  const look = said.tone && SAY[said.tone];
  return (
    <CoachSays color={look?.bg}>
      <Animated.View key={said.text} entering={settle} accessibilityLiveRegion="polite">
        <Text className={cn('text-[16px] leading-[22px]', look && 'font-bold', look?.text)}>{said.text}</Text>
      </Animated.View>
    </CoachSays>
  );
}
const SAY = {
  wrong: { bg: '#3b1c28', text: 'text-[#ff9aa0]' },
  hint: { bg: '#3a2f18', text: 'text-gold' },
  right: { bg: '#143328', text: 'text-primary' },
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
  revealed: { bg: '#1c2438', text: 'text-foreground', title: 'Now you know', button: 'default' },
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
      exiting={SlideOutDown.duration(220).easing(Easing.in(Easing.quad))}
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
    <Animated.View entering={comeUp} exiting={stay} className="flex-1 bg-background px-5" style={{ paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 14) }}>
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
    </Animated.View>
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
