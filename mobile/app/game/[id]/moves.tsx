import { PIECE_IMAGE } from '@/components/board/pieces';
import { EvalBar, forBottom } from '@/components/eval-bar';
import { MoveIcon } from '@/components/game-ui';
import { ScenarioButton, ScenarioCard, useScene } from '@/components/scenario';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useLevel } from '@/lib/level';
import { MOVE_COLOR } from '@/lib/move-badge';
import { getReview, useGame, type MyGame } from '@/lib/my-games';
import { BOARD_COLORS } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { CLASS_LABEL } from '@lib/analysis';
import { sanWords } from '@lib/levels';
import { namesMove, stateOf } from '@lib/moments';
import { parseGame, pliesBefore } from '@lib/pgn';
import { habitFor, plainFor, plainText } from '@lib/plain';
import { inWords, scenarios, type Scenario } from '@lib/scenarios';
import type { MoveClass, MoveReview, Review, Side } from '@lib/types';
import * as Haptics from 'expo-haptics';
import { Redirect, router, Stack, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, GitBranch, Zap } from 'lucide-react-native';
import * as React from 'react';
import { Image, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Chessboard, { type ChessboardRef } from '@/components/chess-board';

// Every move of a reviewed game on the board: its label, the note, and the lines behind the flagged
// ones to play out. The review itself opens on its moments (index.tsx); this is the rest of the game.

const FLAGGED: MoveClass[] = ['inaccuracy', 'mistake', 'blunder'];
/** Who's better, by White's chances (stateOf). */
const STANDING = ['Black is winning', 'Black is better', 'About level', 'White is better', 'White is winning'];

export default function MovesScreen() {
  const { id, ply } = useLocalSearchParams<{ id: string; ply?: string }>();
  const game = useGame(id);
  const [review] = React.useState(() => getReview(id));
  // Opened straight from a link before the game was reviewed: the review comes first.
  if (!game || !review) return <Redirect href={{ pathname: '/game/[id]', params: { id } }} />;
  return <Moves key={game.id} game={game} review={review} start={Number(ply) || 0} />;
}

function Moves({ game, review, start }: { game: MyGame; review: Review; start: number }) {
  const { width } = useWindowDimensions();
  const boardSize = Math.floor((width - 32 - 20) / 8) * 8; // room for the eval bar
  const parsed = React.useMemo(() => parseGame(game.pgn), [game.pgn]);
  const [ply, setPly] = React.useState(Math.min(start, parsed.moves.length));
  const board = React.useRef<ChessboardRef>(null);
  // Players who are just starting get each move spelled out beside its notation.
  const beginner = useLevel() === 'beginner';
  const side = game.side;
  const base = React.useMemo(() => ({ fen: parsed.fens[ply], lastMove: ply > 0 ? parsed.moves[ply - 1] : undefined }), [parsed, ply]);
  const [scene, setScene] = useScene(board, base);
  const scroll = React.useRef<ScrollView>(null);
  const play = (s: Scenario) => {
    scroll.current?.scrollTo({ y: 0, animated: true }); // the board, which the note may have scrolled away
    setScene({ s, step: 0, playing: true });
  };

  const mr = review.moves[ply - 1];
  const name = (s: Side) => (s === 'w' ? game.white : game.black);
  const bottom: Side = side ?? 'w';
  const top: Side = bottom === 'w' ? 'b' : 'w';
  const total = parsed.moves.length;
  const before = pliesBefore(parsed.fens[0]); // a game started from a lesson's position keeps its move numbers
  // Slips: your inaccuracies, mistakes and blunders (both sides' when it isn't your game).
  const standing = stateOf(forBottom(review.evals[ply], 'w'));
  const slips = review.moves.filter((m) => FLAGGED.includes(m.cls) && (!side || m.color === side)).map((m) => m.ply);
  const nextSlip = slips.find((p) => p > ply) ?? slips[0];
  const go = (p: number) => {
    const to = Math.max(0, Math.min(total, p));
    if (to !== ply) Haptics.selectionAsync().catch(() => undefined);
    setScene(null);
    setPly(to);
  };
  const lines = mr ? scenarios(review, mr, side).map((l) => (beginner ? inWords(l, !side || mr.color === side) : l)) : [];
  const plain = React.useMemo(
    () => (beginner ? plainFor(review, ply, !side || review.moves[ply - 1]?.color === side) : undefined),
    [beginner, review, ply, side]
  );
  // While a scenario is on the board, the arrows step through it instead of the game.
  const step = (d: number) => {
    if (!scene) return go(ply + d);
    const to = Math.max(0, Math.min(scene.s.moves.length, scene.step + d));
    if (to !== scene.step) Haptics.selectionAsync().catch(() => undefined);
    setScene({ ...scene, step: to, playing: false });
  };

  return (
    <>
      <Stack.Screen options={{ title: 'All moves' }} />
      <ScrollView ref={scroll} contentContainerClassName="gap-3 px-4 pb-12 pt-1" contentInsetAdjustmentBehavior="automatic">
        <PlayerBar name={name(top)} you={false} color={top} accuracy={review.accuracy[top]} />
        <View className="flex-row gap-2">
          <EvalBar height={boardSize} share={forBottom(review.evals[ply], bottom)} bottom={bottom} />
          <View className="overflow-hidden rounded-[6px]">
            <Chessboard
              ref={board}
              boardSize={boardSize}
              fen={parsed.fens[0]}
              flipped={side === 'b'}
              colors={BOARD_COLORS}
              durations={{ move: 140 }}
              gestureEnabled={false}
            />
          </View>
        </View>
        <PlayerBar name={name(bottom)} you={!!side} color={bottom} accuracy={review.accuracy[bottom]} />

        <MoveStrip moves={review.moves} before={before} ply={ply} onPick={go} />

        <View className="flex-row items-center gap-2">
          <Button variant="secondary" size="icon" onPress={() => go(0)} accessibilityLabel="Start">
            <Icon as={ChevronsLeft} size={22} className="text-foreground" />
          </Button>
          <Button variant="secondary" className="flex-1" onPress={() => step(-1)} accessibilityLabel="Previous move">
            <Icon as={ChevronLeft} size={26} className="text-foreground" />
          </Button>
          <Button variant="secondary" className="flex-1" onPress={() => step(1)} accessibilityLabel="Next move">
            <Icon as={ChevronRight} size={26} className="text-foreground" />
          </Button>
          <Button variant="secondary" size="icon" onPress={() => go(total)} accessibilityLabel="End">
            <Icon as={ChevronsRight} size={22} className="text-foreground" />
          </Button>
        </View>
        <Text className="text-center text-xs font-semibold tabular-nums text-muted-foreground">
          {scene
            ? `Line · move ${scene.step} of ${scene.s.moves.length}`
            : `${ply === 0 ? 'Start position' : `Move ${Math.ceil((before + ply) / 2)} of ${Math.ceil((before + total) / 2)}`} · ${STANDING[standing]}`}
        </Text>

        {nextSlip !== undefined && !scene && (
          <Button variant="secondary" onPress={() => go(nextSlip)}>
            <Icon as={Zap} size={19} className="text-gold" fill="#ffc83d" />
            <Text>{slips.length === 1 ? 'Go to the mistake' : nextSlip > ply ? 'Next mistake' : 'Back to the first mistake'}</Text>
          </Button>
        )}

        {mr && (
          <Card className="gap-2 px-4 py-4" style={{ borderLeftWidth: 4, borderLeftColor: MOVE_COLOR[mr.cls] }}>
            <View className="flex-row items-center gap-3">
              <MoveIcon cls={mr.cls} size={34} />
              <View className="flex-1">
                <Text className="text-lg font-black">
                  {Math.ceil((before + mr.ply) / 2)}
                  {mr.color === 'w' ? '.' : '…'} {mr.san}
                </Text>
                <Text style={{ color: MOVE_COLOR[mr.cls] }} className="text-sm font-extrabold">
                  {CLASS_LABEL[mr.cls]}
                  {side ? <Text className="text-sm font-semibold text-muted-foreground">{mr.color === side ? ' · you' : ` · ${name(mr.color)}`}</Text> : null}
                </Text>
              </View>
            </View>
            {beginner && <Text className="text-sm text-muted-foreground">{sanWords(mr.san)}</Text>}
            {/* Just starting: the note in words and a habit, instead of the whole line. */}
            {plain ? (
              <>
                <Text className="leading-6">{plainText(plain)}</Text>
                {FLAGGED.includes(mr.cls) && mr.theme && mr.color === side && (
                  <Text className="text-sm font-semibold text-gold">{habitFor(plain.topic, mr.theme).habit}</Text>
                )}
              </>
            ) : (
              mr.explanation && <Text className="leading-6">{mr.explanation}</Text>
            )}
            {mr.bestSan && mr.bestSan !== mr.san && FLAGGED.includes(mr.cls) && (plain || !namesMove(mr.explanation, mr.bestSan)) && (
              <Text className="text-sm font-bold text-primary">
                Best was {mr.bestSan}
                {beginner ? ` (${sanWords(mr.bestSan)})` : ''}
              </Text>
            )}
            {lines.length > 0 && !scene && (
              <View className="mt-1 gap-2">
                {lines.map((l) => (
                  <ScenarioButton key={l.kind} scenario={l} words={beginner} onPress={() => play(l)} />
                ))}
              </View>
            )}
          </Card>
        )}

        {scene && (
          <ScenarioCard
            scene={scene}
            words={beginner}
            onStep={(n) => setScene({ ...scene, step: n, playing: false })}
            onReplay={() => setScene({ ...scene, step: 0, playing: true })}
            onClose={() => setScene(null)}
          />
        )}

        <Button
          variant="secondary"
          onPress={() => router.push({ pathname: '/board', params: { game: game.id, ply: String(ply), ...(side && { side }) } })}
          accessibilityHint="Opens this position on a board where you move both sides">
          <Icon as={GitBranch} size={20} className="text-foreground" />
          <Text>Try other moves here</Text>
        </Button>
      </ScrollView>
    </>
  );
}

function PlayerBar({ name, you, color, accuracy }: { name: string; you: boolean; color: Side; accuracy?: number | null }) {
  return (
    <View className="flex-row items-center gap-2.5">
      <View style={{ backgroundColor: color === 'w' ? BOARD_COLORS.black : BOARD_COLORS.white }} className="size-8 items-center justify-center rounded-[10px]">
        <Image source={PIECE_IMAGE[`${color}k`]} style={{ width: 27, height: 27 }} fadeDuration={0} />
      </View>
      <Text className="flex-1 font-extrabold" numberOfLines={1}>
        {you && name !== 'You' ? `You · ${name}` : name}
      </Text>
      {accuracy != null && (
        <Text className="text-[13px] font-bold tabular-nums text-muted-foreground">
          Accuracy <Text className="text-[15px] font-black">{accuracy}</Text>
        </Text>
      )}
    </View>
  );
}

/** Every move as a chip, its label's icon on the notable ones; the current one is lit and kept in view. */
function MoveStrip({ moves, before, ply, onPick }: { moves: MoveReview[]; before: number; ply: number; onPick: (ply: number) => void }) {
  const scroll = React.useRef<ScrollView>(null);
  const xs = React.useRef<number[]>([]);
  const { width } = useWindowDimensions();
  const center = React.useCallback((x: number, animated: boolean) => scroll.current?.scrollTo({ x: Math.max(0, x - width / 2 + 40), animated }), [width]);
  React.useEffect(() => {
    const x = xs.current[ply - 1];
    if (x !== undefined) center(x, true);
  }, [ply, center]);
  return (
    <ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-1.5 py-1">
      {moves.map((m) => {
        const marked = m.cls !== 'good' && m.cls !== 'excellent' && m.cls !== 'best' && m.cls !== 'book';
        const on = m.ply === ply;
        return (
          <Pressable
            key={m.ply}
            onLayout={(e) => {
              xs.current[m.ply - 1] = e.nativeEvent.layout.x;
              // The review can open on a move before the chips are laid out: centre it once they are.
              if (m.ply === ply) center(e.nativeEvent.layout.x, false);
            }}
            onPress={() => onPick(m.ply)}
            accessibilityRole="button"
            accessibilityLabel={`${Math.ceil((before + m.ply) / 2)}${m.color === 'w' ? '.' : '…'} ${m.san}, ${CLASS_LABEL[m.cls]}`}
            className={cn('h-9 flex-row items-center gap-1.5 rounded-xl px-2.5', on ? 'bg-foreground' : 'bg-card')}>
            {m.color === 'w' && (
              <Text className={cn('text-xs font-bold', on ? 'text-background' : 'text-muted-foreground')}>{Math.ceil((before + m.ply) / 2)}.</Text>
            )}
            <Text className={cn('font-extrabold', on ? 'text-background' : 'text-foreground')}>{m.san}</Text>
            {marked && <MoveIcon cls={m.cls} size={16} />}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
