import { BoardArrows } from '@/components/board-arrows';
import Chessboard, { type ChessboardRef } from '@/components/chess-board';
import { Footer, ResultBanner, RunBar } from '@/components/game-ui';
import { useScene } from '@/components/scenario';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { markDone } from '@/lib/activity';
import { useLevel } from '@/lib/level';
import { getReview, listGames } from '@/lib/my-games';
import { getChecks, recordCheck } from '@/lib/store';
import { BOARD_COLORS } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { playLine } from '@lib/analysis';
import { checkRound, checksFrom, safeFirst, type Check } from '@lib/blunder-check';
import { formatLine } from '@lib/explain';
import { sanWords, type Level } from '@lib/levels';
import type { Scenario } from '@lib/scenarios';
import { CHECKED } from '@lib/today';
import * as Haptics from 'expo-haptics';
import { router, Stack } from 'expo-router';
import * as React from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';

// Blunder check: two moves in a position from a real game, one of them a blunder. You say which one is
// safe, and the board shows what the other runs into. Your own reviewed games come first.

/** Games to look through: enough for a few rounds, quick to read. */
const GAMES = 15;
const COLORS = { A: '#5b8cff', B: '#ff8a3d' } as const;
type Choice = keyof typeof COLORS;
type Asked = Check & { opponent?: string };

function newRound(level: Level): Asked[] {
  const opponents = new Map<string, string>();
  const mine: Check[] = [];
  const theirs: Check[] = [];
  for (const g of listGames().filter((x) => x.reviewed && x.side).slice(0, GAMES)) {
    const review = getReview(g.id);
    if (!review) continue;
    const other = g.side === 'w' ? 'b' : 'w';
    const [own, foe] = [checksFrom(review, g.id, g.side), checksFrom(review, g.id, other)];
    for (const c of [...own, ...foe]) opponents.set(c.id, g.side === 'w' ? g.black : g.white);
    mine.push(...own);
    theirs.push(...foe);
  }
  return checkRound([...mine, ...theirs], getChecks(), level, Date.now()).map((c) => ({ ...c, opponent: opponents.get(c.id) }));
}

export default function BlunderCheckScreen() {
  const level = useLevel();
  const [round, setRound] = React.useState(() => newRound(level));
  const [at, setAt] = React.useState(0);
  const [picked, setPicked] = React.useState<Choice>();
  const [right, setRight] = React.useState(0);
  const scroll = React.useRef<ScrollView>(null);
  const check = round[at];

  if (!check) {
    const missed = round.length - right;
    return (
      <View className="flex-1 justify-center gap-4 p-6">
        <Stack.Screen options={{ title: 'Blunder check' }} />
        <Text className="text-3xl font-black tracking-tight">
          {right} of {round.length} safe
        </Text>
        <Text className="leading-6 text-muted-foreground">
          {missed ? `${missed === 1 ? 'The one' : `The ${missed}`} you missed ${missed === 1 ? 'comes' : 'come'} back another day.` : 'You kept everything.'} In your next game, ask it before every move: what can they take or check after this?
        </Text>
        <Button
          onPress={() => {
            setRound(newRound(level));
            setAt(0);
            setRight(0);
          }}>
          <Text>Ten more</Text>
        </Button>
        <Button variant="secondary" onPress={() => router.back()}>
          <Text>Done</Text>
        </Button>
      </View>
    );
  }

  const safe: Choice = safeFirst(check) ? 'A' : 'B';
  function pick(c: Choice) {
    setPicked(c);
    const ok = c === safe;
    if (ok) setRight((n) => n + 1);
    recordCheck(check.id, ok);
    if (at === round.length - 1) markDone(CHECKED);
    Haptics.notificationAsync(ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error).catch(() => undefined);
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Blunder check' }} />
      <ScrollView ref={scroll} contentContainerClassName="gap-4 px-4 pb-8 pt-2" contentInsetAdjustmentBehavior="automatic">
        <RunBar done={at + (picked ? 1 : 0)} total={round.length} />
        <Position
          key={`${check.id}:${at}`}
          check={check}
          safe={safe}
          picked={picked}
          beginner={level === 'beginner'}
          onPick={pick}
          onAnswer={() => scroll.current?.scrollToEnd({ animated: true })}
        />
      </ScrollView>
      {picked && (
        <Footer>
          <Button
            className="flex-1"
            onPress={() => {
              setPicked(undefined);
              setAt((n) => n + 1);
              scroll.current?.scrollTo({ y: 0, animated: false });
            }}>
            <Text>{at === round.length - 1 ? 'Finish' : 'Next'}</Text>
          </Button>
        </Footer>
      )}
    </>
  );
}

function Position({ check, safe, picked, beginner, onPick, onAnswer }: { check: Asked; safe: Choice; picked?: Choice; beginner: boolean; onPick: (c: Choice) => void; onAnswer: () => void }) {
  const { width, height } = useWindowDimensions();
  const size = Math.floor(Math.min(width - 32, height * 0.48) / 8) * 8;
  const board = React.useRef<ChessboardRef>(null);
  const base = React.useMemo(() => ({ fen: check.fen }), [check.fen]);
  const [scene, setScene] = useScene(board, base);
  const { moves, blunder } = React.useMemo(() => {
    const [good] = playLine(check.fen, [check.safe], 1);
    const bad = playLine(check.fen, [check.bad, ...check.line], 1 + check.line.length);
    const s: Scenario = { kind: 'played', title: '', start: check.fen, fromPly: 1, moves: bad, text: formatLine(bad), outcome: '' };
    return { moves: safe === 'A' ? { A: good, B: bad[0] } : { A: bad[0], B: good }, blunder: s };
  }, [check, safe]);
  const side = check.fen.split(' ')[1] === 'w' ? 'w' : 'b';
  const name = (m: (typeof moves)['A']) => (beginner ? sanWords(m.san).replace(/^./, (c) => c.toUpperCase()) : formatLine([m]));
  const show = () => setScene({ s: blunder, step: 0, playing: true });

  return (
    <>
      <View className="gap-1">
        <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground" numberOfLines={1}>
          {side === 'w' ? 'White' : 'Black'} to play · {check.opponent ? `your game vs ${check.opponent}` : 'a game on Lichess'}
        </Text>
        <Text className="text-3xl font-black tracking-tight" accessibilityRole="header">
          Which move is safe?
        </Text>
      </View>
      <View style={{ width: size, height: size }} className="self-center overflow-hidden rounded-[6px]">
        <Chessboard ref={board} boardSize={size} fen={check.fen} flipped={side === 'b'} gestureEnabled={false} colors={BOARD_COLORS} durations={{ move: 160 }} />
        {!scene && <BoardArrows size={size} flipped={side === 'b'} arrows={(['A', 'B'] as const).map((c) => ({ from: moves[c].from, to: moves[c].to, color: COLORS[c] }))} />}
      </View>
      <View className="flex-row gap-3">
        {(['A', 'B'] as const).map((c) => (
          <Pressable
            key={c}
            disabled={!!picked}
            onPress={() => {
              onPick(c);
              show();
            }}
            accessibilityRole="button"
            accessibilityLabel={`${c}: ${sanWords(moves[c].san)}${!picked ? '' : c === safe ? ', safe' : ', loses'}`}
            accessibilityState={{ disabled: !!picked, selected: picked === c }}
            className={cn('flex-1 flex-row items-center gap-3 rounded-2xl border-2 border-border bg-card px-3 py-3 active:opacity-70', picked && (c === safe ? 'border-primary' : 'border-destructive'))}>
            <View style={{ backgroundColor: COLORS[c] }} className="size-8 items-center justify-center rounded-full">
              <Text className="font-black text-[#0b1020]">{c}</Text>
            </View>
            <View className="flex-1">
              <Text className="font-bold">{name(moves[c])}</Text>
              {picked && <Text className={cn('text-xs font-bold', c === safe ? 'text-primary' : 'text-destructive')}>{c === safe ? 'Safe' : 'Loses'}</Text>}
            </View>
          </Pressable>
        ))}
      </View>
      {picked && (
        // The reason has to be on the screen, also on a small phone.
        <View onLayout={onAnswer}>
          <ResultBanner grade={picked === safe ? 'solved' : 'revealed'} title={`${picked === safe ? 'Right' : 'No'}, ${safe === 'A' ? 'B' : 'A'} loses`}>
            <Text className="text-sm leading-5">{beginner ? check.plain : check.why}</Text>
            <Pressable onPress={show} accessibilityRole="button" hitSlop={8} className="self-start pt-1 active:opacity-60">
              <Text className="text-sm font-extrabold text-primary">Show it again</Text>
            </Pressable>
          </ResultBanner>
        </View>
      )}
    </>
  );
}
