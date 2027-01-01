import { BoardArrows } from '@/components/board-arrows';
import { CastleButtons } from '@/components/castle-buttons';
import { EvalBar, forBottom } from '@/components/eval-bar';
import { Footer } from '@/components/game-ui';
import { PlayItOut } from '@/components/play-it-out';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { getLive, isSaved, keepBoard, openBoard, saveBoard, setLive, type OpenBoard } from '@/lib/board';
import { APP_NAME } from '@/lib/brand';
import { useLive } from '@/lib/live';
import { BOARD_COLORS, THEME } from '@/lib/theme';
import { CANCELABLE, cn } from '@/lib/utils';
import { landing, startNumber, titleOf } from '@lib/chess960';
import { forWhite, lineText, scoreText } from '@lib/live';
import {
  emptyBoard,
  fenAt,
  kidsAt,
  makeMain,
  movesTo,
  onMainLine,
  openingAt,
  playMove,
  readPaste,
  removeMove,
  tokens,
  type Board,
  type Path,
  type Tree,
} from '@lib/tree';
import type { Side } from '@lib/types';
import type { EngineLine } from '@lib/uci';
import { Chess, type Square } from 'chess.js';
import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams, useNavigation } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { ChevronLeft, ChevronRight, ClipboardPaste, CornerLeftUp, Plus, Save, Search, Trash2, FlipHorizontal2 } from 'lucide-react-native';
import * as React from 'react';
import { Alert, Modal, Platform, Pressable, ScrollView, type TextInput, useWindowDimensions, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Chessboard, { type ChessboardRef, type MoveResult } from '@/components/chess-board';

// Both sides: move either colour and see what Stockfish thinks. Go back and play something else and it
// becomes a side line. Save it and it's a game like any other, review included.

const BEST = '#2ed17a';
const squares = (uci: string) => ({ from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square });
const tick = () => void Haptics.selectionAsync().catch(() => undefined);

export default function BoardScreen() {
  const params = useLocalSearchParams<OpenBoard>();
  const [first] = React.useState(() => {
    try {
      return openBoard(params);
    } catch {
      return undefined;
    }
  });
  if (!first) {
    return (
      <View className="flex-1 items-center justify-center gap-4 p-6">
        <Stack.Screen options={{ title: 'Free board' }} />
        <Text className="text-center text-muted-foreground">That game isn’t on the phone any more.</Text>
        <Button onPress={() => router.replace('/board')}>
          <Text>Open an empty board</Text>
        </Button>
      </View>
    );
  }
  return <BothSides first={first} from={params.game} />;
}

function BothSides({ first, from }: { first: Board; from?: string }) {
  const { width } = useWindowDimensions();
  const size = Math.floor((width - 32 - 20) / 8) * 8; // room for the eval bar
  const board = React.useRef<ChessboardRef>(null);
  const page = React.useRef<ScrollView>(null);
  const pasteInput = React.useRef<TextInput>(null);
  const [b, setB] = React.useState(first);
  const [saved, setSaved] = React.useState(() => (isSaved(first) ? first.tree : undefined));
  const [on, setOn] = React.useState(getLive);
  const [pasting, setPasting] = React.useState(false);
  const { tree, path, flipped } = b;

  const fen = React.useMemo(() => fenAt(tree, path), [tree, path]);
  const line = React.useMemo(() => movesTo(tree, path), [tree, path]);
  const last = line.at(-1);
  const turn = fen.split(' ')[1] as Side;
  const over = React.useMemo(() => endOf(fen), [fen]);
  const number = React.useMemo(() => startNumber(tree.start), [tree.start]);
  const opening = React.useMemo(() => openingAt(tree, path), [tree, path]) ?? (number === undefined ? undefined : titleOf(number));
  const { lines, failed, before } = useLive(on && !over ? fen : undefined);
  const next = kidsAt(tree, path)[0];
  const dirty = tree.kids.length > 0 && tree !== saved;

  // The board follows `fen`. A move made by hand is on it already.
  const shown = React.useRef({ fen: '', length: 0 });
  React.useEffect(() => {
    const was = shown.current;
    shown.current = { fen, length: path.length };
    if (was.fen === fen) return;
    const move = last ? squares(last.uci) : null;
    const forward = move && path.length === was.length + 1;
    board.current?.resetBoard(fen, { lastMove: move, slide: forward ? { ...move, to: landing(fenAt(tree, path.slice(0, -1)), last!.uci) } : undefined });
  }, [fen, last, tree, path]);

  // Kept as you go: "Both sides" opens on it again. Not when it was opened from a game, which would take
  // the place of the board you left there: that one asks before it closes instead.
  const keeping = !from;
  React.useEffect(() => {
    if (keeping && b !== first) keepBoard(b);
  }, [b, first, keeping]);
  const nav = useNavigation();
  usePreventRemove(!keeping && dirty, ({ data }) =>
    Alert.alert(
      'Save your moves?',
      'They go into your games.',
      [
        { text: 'Stay here', style: 'cancel' },
        { text: 'Don’t save', style: 'destructive', onPress: () => nav.dispatch(data.action) },
        {
          text: 'Save',
          onPress: () => {
            if (save()) nav.dispatch(data.action);
          },
        },
      ],
      CANCELABLE
    )
  );

  const go = React.useCallback((to: Path) => {
    tick();
    setB((x) => ({ ...x, path: to }));
  }, []);

  function play(uci: string) {
    const to = playMove(tree, path, uci);
    if (to) setB((x) => ({ ...x, ...to }));
    return to;
  }

  function onMove({ move }: MoveResult) {
    // A step back or forward while the piece was sliding: the move belongs to a position that's gone.
    const same = move.before.split(' ', 2).join() === fen.split(' ', 2).join();
    const to = same ? play(move.from + move.to + (move.promotion ?? '')) : undefined;
    if (to) shown.current = { fen: fenAt(to.tree, to.path), length: to.path.length };
    else board.current?.resetBoard(fen, { lastMove: last ? squares(last.uci) : null });
  }

  /** Runs `then`, after asking when there's something here that isn't saved. */
  function replacing(then: () => void) {
    if (!dirty) return then();
    Alert.alert(
      'Leave these moves?',
      'They aren’t saved.',
      [
        { text: 'Keep them', style: 'cancel' },
        { text: 'Clear the board', style: 'destructive', onPress: then },
      ],
      CANCELABLE
    );
  }

  /** Takes the current move out with all that follows it, asking first when that's more than the one move. */
  function remove() {
    const then = () => setB({ ...b, ...removeMove(tree, path) });
    if (!next) return then();
    Alert.alert(
      `Delete from ${last?.san}?`,
      'The moves after it go too, side lines included.',
      [
        { text: 'Keep them', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: then },
      ],
      CANCELABLE
    );
  }

  function show(next: Board) {
    setB(next);
    setSaved(undefined);
    setPasting(false);
    page.current?.scrollTo({ y: 0, animated: false });
  }

  /** Whether it was saved. */
  function save() {
    try {
      const game = saveBoard(b);
      setB({ ...b, game });
      setSaved(tree);
    } catch (e) {
      Alert.alert('That couldn’t be saved', e instanceof Error ? e.message : undefined, undefined, CANCELABLE);
      return false;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    return true;
  }

  const best = lines[0];
  const score = best && forWhite(best, turn);
  const side: Side = flipped ? 'b' : 'w';
  const share = over ? (over.winner ? (over.winner === side ? 100 : 0) : 50) : forBottom(score, side);

  return (
    <View className="flex-1">
      <Stack.Screen
        options={{
          title: 'Free board',
          headerRight: () => (
            <View className="flex-row gap-5 px-2">
              <Pressable onPress={() => setPasting(true)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Paste a game or a position">
                <Icon as={ClipboardPaste} size={22} className="text-foreground" />
              </Pressable>
              <Pressable onPress={() => replacing(() => show(emptyBoard()))} hitSlop={10} accessibilityRole="button" accessibilityLabel="New board">
                <Icon as={Plus} size={24} className="text-foreground" />
              </Pressable>
            </View>
          ),
        }}
      />
      <ScrollView ref={page} contentContainerClassName="gap-3 px-4 pb-6 pt-1">
        <View className="flex-row gap-2">
          <EvalBar height={size} share={share} bottom={side} />
          <View style={{ width: size, height: size }} className="overflow-hidden rounded-[6px]">
            <Chessboard
              ref={board}
              boardSize={size}
              fen={first.tree.start}
              flipped={flipped}
              colors={BOARD_COLORS}
              durations={{ move: 140 }}
              gestureEnabled={!over}
              onMove={onMove}>
              {best?.pv[0] && <BoardArrows size={size} flipped={flipped} arrows={[{ ...squares(best.pv[0]), color: BEST }]} />}
            </Chessboard>
          </View>
        </View>

        <View className="min-h-[96px] gap-1.5">
          {over ? (
            <Text className="font-extrabold">{over.text}</Text>
          ) : !on ? (
            <Text className="text-sm text-muted-foreground">{turn === 'w' ? 'White' : 'Black'} to move.</Text>
          ) : failed ? (
            <Text className="text-sm text-muted-foreground">Stockfish stopped. Play a move, or turn analysis off and on.</Text>
          ) : best ? (
            lines.map((l, i) => <LiveLine key={i} line={l} fen={fen} turn={turn} onPress={() => l.pv[0] && (tick(), play(l.pv[0]))} />)
          ) : before ? (
            // The last position's lines, dimmed, rather than a blink at every move.
            <View className="gap-1.5 opacity-40" pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              {before.lines.map((l, i) => (
                <LiveLine key={i} line={l} fen={before.fen} turn={before.fen.split(' ')[1] as Side} />
              ))}
            </View>
          ) : (
            <Text className="text-sm text-muted-foreground">Stockfish is looking…</Text>
          )}
        </View>

        {!over && <CastleButtons fen={fen} onCastle={play} />}

        {/* As tall with one move in it as with the words before the first. */}
        <Card className="min-h-[65px] justify-center gap-1 px-3 py-3">
          {opening && <Text className="px-1.5 text-xs font-bold text-muted-foreground">{opening}</Text>}
          {tree.kids.length ? (
            <MoveList tree={tree} path={path} onPick={go} />
          ) : (
            <Text className="px-1.5 text-sm text-muted-foreground">Move either side. Go back and try another move, and it becomes a side line.</Text>
          )}
        </Card>

        <View className="flex-row items-center justify-between rounded-2xl bg-card px-4 py-2.5">
          <Text className="font-bold">Show the best moves</Text>
          <Switch
            value={on}
            onValueChange={(v) => {
              tick();
              setLive(v);
              setOn(v);
            }}
            trackColor={{ true: THEME.dark.primary, false: THEME.dark.secondary }}
            accessibilityLabel="Show the best moves"
          />
        </View>

        <PlayItOut start={tree.start} moves={line.map((m) => m.uci)} side={turn} from={{ title: 'From your analysis' }} label="Play it out against a bot" />

        {/* Last, so that the first move doesn't push the rest down. */}
        {last && (
          <View className="flex-row gap-2">
            {!onMainLine(path) && (
              <Button size="sm" variant="outline" className="flex-1" onPress={() => setB({ ...b, ...makeMain(tree, path) })}>
                <Icon as={CornerLeftUp} size={16} className="text-foreground" />
                <Text>Make it the main line</Text>
              </Button>
            )}
            <Button size="sm" variant="outline" className="flex-1" onPress={remove}>
              <Icon as={Trash2} size={16} className="text-foreground" />
              <Text>Delete from {last.san}</Text>
            </Button>
          </View>
        )}
      </ScrollView>

      <Modal
        visible={pasting}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setPasting(false)}
        onShow={() => Platform.OS === 'android' && setTimeout(() => pasteInput.current?.focus(), 150)}>
        <Paste input={pasteInput} onCancel={() => setPasting(false)} onLoad={(p) => replacing(() => show({ ...emptyBoard(), ...p, path: [] }))} />
      </Modal>

      <Footer>
        <Button variant="secondary" className="flex-1 px-0" disabled={!path.length} onPress={() => go(path.slice(0, -1))} accessibilityLabel="Previous move">
          <Icon as={ChevronLeft} size={26} className="text-foreground" />
        </Button>
        <Button variant="secondary" className="flex-1 px-0" disabled={!next} onPress={() => go([...path, 0])} accessibilityLabel="Next move">
          <Icon as={ChevronRight} size={26} className="text-foreground" />
        </Button>
        <Button variant="secondary" className="flex-1 px-0" onPress={() => (tick(), setB({ ...b, flipped: !flipped }))} accessibilityLabel="Flip the board">
          <Icon as={FlipHorizontal2} size={22} className="text-foreground" />
        </Button>
        {b.game && !dirty && tree === saved ? (
          <Button
            className="flex-[1.7] px-2"
            onPress={() => {
              const to = { pathname: '/game/[id]', params: { id: b.game!.id } } as const;
              // Back to the review it was opened from, or on to one.
              if (b.game!.id === from) router.dismissTo(to);
              else router.push(to);
            }}>
            <Icon as={Search} size={18} className="text-primary-foreground" />
            <Text>Review</Text>
          </Button>
        ) : (
          <Button className="flex-[1.7] px-2" variant={dirty ? 'default' : 'secondary'} disabled={!dirty} onPress={save}>
            <Icon as={Save} size={18} className={dirty ? 'text-primary-foreground' : 'text-foreground'} />
            <Text>Save</Text>
          </Button>
        )}
      </Footer>
    </View>
  );
}

/** How the game is over in a position, if it is. */
function endOf(fen: string): { text: string; winner?: Side } | undefined {
  const c = new Chess(fen);
  if (c.isCheckmate()) return c.turn() === 'w' ? { text: 'Checkmate. Black wins.', winner: 'b' } : { text: 'Checkmate. White wins.', winner: 'w' };
  if (c.isStalemate()) return { text: 'Stalemate: a draw.' };
  if (c.isInsufficientMaterial()) return { text: 'A draw: neither side can checkmate.' };
  return undefined;
}

/** One of the engine's lines: its score, and its moves. Tap it to play the first. */
function LiveLine({ line, fen, turn, onPress }: { line: EngineLine; fen: string; turn: Side; onPress?: () => void }) {
  const text = React.useMemo(() => lineText(fen, line.pv), [fen, line.pv]);
  const score = forWhite(line, turn);
  const white = score.mate !== undefined ? score.mate > 0 : (score.cp ?? 0) >= 0;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${scoreText(score)}, ${text}`}
      accessibilityHint="Plays the first move"
      className="flex-row items-center gap-2.5 active:opacity-60">
      <View className={cn('min-w-[52px] items-center rounded-md px-1.5 py-0.5', white ? 'bg-foreground' : 'border border-border bg-[#0b1020]')}>
        <Text className={cn('text-sm font-black tabular-nums', white ? 'text-background' : 'text-foreground')}>{scoreText(score)}</Text>
      </View>
      <Text className="flex-1 text-sm font-semibold" numberOfLines={1}>
        {text}
      </Text>
    </Pressable>
  );
}

const LIST_HEIGHT = 160;

/** The moves, side lines in brackets. Tap one to go there; the current one is lit and kept in view. */
const MoveList = React.memo(function MoveList({ tree, path, onPick }: { tree: Tree; path: Path; onPick: (p: Path) => void }) {
  const list = React.useMemo(() => tokens(tree), [tree]);
  const here = path.join();
  const scroll = React.useRef<ScrollView>(null);
  const ys = React.useRef(new Map<string, number>());
  const center = React.useCallback((y: number) => scroll.current?.scrollTo({ y: Math.max(0, y - LIST_HEIGHT / 2 + 16), animated: true }), []);
  React.useEffect(() => {
    const y = here ? ys.current.get(here) : 0;
    if (y !== undefined) center(y);
  }, [here, center]);
  return (
    <ScrollView
      ref={scroll}
      style={{ maxHeight: LIST_HEIGHT }}
      nestedScrollEnabled
      alwaysBounceVertical={false}
      contentContainerClassName="flex-row flex-wrap items-center">
      {list.map((t) => {
        if (t.kind !== 'move')
          return (
            <Text key={t.key} className="text-sm text-muted-foreground">
              {t.kind === 'open' ? '(' : ')'}
            </Text>
          );
        const key = t.path.join();
        const lit = key === here;
        return (
          <Pressable
            key={key}
            onLayout={(e) => {
              ys.current.set(key, e.nativeEvent.layout.y);
              if (lit) center(e.nativeEvent.layout.y);
            }}
            onPress={() => onPick(t.path)}
            accessibilityRole="button"
            accessibilityState={{ selected: lit }}
            className={cn('rounded-md px-1.5 py-1', lit && 'bg-gold')}>
            <Text className={cn('text-[15px]', lit ? 'font-black text-[#2b1d00]' : t.depth ? 'text-muted-foreground' : 'font-bold')}>{t.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
});

/** Paste a game (PGN) or a position (FEN). */
function Paste({ input, onLoad, onCancel }: { input: React.Ref<TextInput>; onLoad: (p: ReturnType<typeof readPaste>) => void; onCancel: () => void }) {
  const insets = useSafeAreaInsets();
  const text = React.useRef('');
  const [error, setError] = React.useState<string>();
  function load() {
    try {
      const p = readPaste(text.current);
      onLoad(p);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That couldn’t be read.');
    }
  }
  return (
    // A sheet on iPhone; on Android it fills the screen, under the clock.
    <View style={{ paddingTop: (Platform.OS === 'android' ? insets.top : 0) + 24 }} className="flex-1 gap-3 bg-background px-4">
      <Text className="text-2xl font-black tracking-tight" accessibilityRole="header">
        Paste a game or a position
      </Text>
      <Text className="text-sm text-muted-foreground">
        On Chess.com and Lichess it’s in the share menu, as PGN (the whole game) or FEN (one position). Or pick {APP_NAME} in that menu to open it right away.
      </Text>
      <Input
        ref={input}
        // Uncontrolled, like the username fields: a busy JS thread would write old text back.
        onChangeText={(v) => {
          text.current = v;
          setError(undefined);
        }}
        multiline
        autoFocus={Platform.OS === 'ios'} // Android opens no keyboard for this until the sheet is up: see onShow
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        placeholder="1.e4 e5 2.Nf3 …"
        accessibilityLabel="Game or position"
        className="h-32 items-start py-2"
        style={{ textAlignVertical: 'top' }}
      />
      {error && <Text className="text-sm text-destructive">{error}</Text>}
      <View className="flex-row gap-3">
        <Button variant="secondary" className="flex-1" onPress={onCancel}>
          <Text>Cancel</Text>
        </Button>
        <Button className="flex-[1.6]" onPress={load}>
          <Text>Put it on the board</Text>
        </Button>
      </View>
    </View>
  );
}
