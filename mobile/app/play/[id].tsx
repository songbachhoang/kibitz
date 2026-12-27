import { BoardArrows } from '@/components/board-arrows';
import { CastleButtons } from '@/components/castle-buttons';
import { BotChips, BotTile } from '@/components/bot-ui';
import { Footer } from '@/components/game-ui';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { createNativeEngine } from '@/engine/native-engine';
import { finishPlay, getPlay, reopenPlay, savePlay, setPrefs, startPlay } from '@/lib/play';
import { BOARD_COLORS } from '@/lib/theme';
import { CANCELABLE, cn } from '@/lib/utils';
import { botMove, getBot } from '@lib/bots';
import { boardOf, ending, helpUsed, takeBack, toMove, worthKeeping, yourMoves, type Ending, type PlayGame } from '@lib/play';
import { pliesBefore } from '@lib/pgn';
import { NAME } from '@lib/tactics';
import { plyLabel } from '@lib/traps';
import type { Engine } from '@lib/uci';
import type { Chess, Square } from 'chess.js';
import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Flag, Lightbulb, Undo2 } from 'lucide-react-native';
import * as React from 'react';
import { Alert, ScrollView, useWindowDimensions, View } from 'react-native';
import Chessboard, { type ChessboardRef, type MoveResult } from '@/components/chess-board';

// A game against a bot. The game is its moves (src/lib/play.ts), saved after each of yours; the bot
// answers whenever it's its turn. When it ends it joins your games, ready to review.

const HINT = 'rgba(255, 200, 61, 0.55)';
const GOLD = '#ffc83d';
/** The bot takes at least this long, so its move doesn't land on top of yours. */
const PAUSE_MS = 650;
const HINT_SEARCH = { depth: 18, ms: 700 };
const sq = (uci: string) => ({ from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square });

export default function PlayScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PlayById key={id} id={id} />;
}

function PlayById({ id }: { id: string }) {
  const [game] = React.useState(() => getPlay(id));
  if (!game) {
    return (
      <View className="flex-1 items-center justify-center gap-4 p-6">
        <Stack.Screen options={{ title: 'Play' }} />
        <Text className="text-center text-muted-foreground">This game is over. If it was long enough to review, it’s in your games.</Text>
        <Button onPress={() => router.replace('/play')}>
          <Text>Play another</Text>
        </Button>
      </View>
    );
  }
  return <Play initial={game} />;
}

type Last = { label: string; bot: boolean };
const lastOf = (g: PlayGame, c: Chess): Last | undefined => {
  const m = c.history({ verbose: true }).at(-1);
  return m && { label: plyLabel(pliesBefore(m.before) + 1, m.san), bot: m.color !== g.side };
};

function Play({ initial }: { initial: PlayGame }) {
  const { width } = useWindowDimensions();
  const size = Math.floor((width - 32) / 8) * 8;
  const board = React.useRef<ChessboardRef>(null);
  const engine = React.useRef<Engine | null>(null);
  // The game's position, moved along with `g` (replaying a long game at every move would be slow).
  const [chess] = React.useState(() => boardOf(initial));
  const [firstFen] = React.useState(() => chess.fen());
  const [g, setG] = React.useState(initial);
  const [end, setEnd] = React.useState<Ending>();
  const [last, setLast] = React.useState<Last | undefined>(() => lastOf(initial, chess));
  const [hint, setHint] = React.useState<{ uci: string; arrow: boolean }>();
  const [hinting, setHinting] = React.useState(false);
  /** The engine stopped twice in a row: the bot waits for you to try again. */
  const [stuck, setStuck] = React.useState(false);
  // Read in onMove and after a search, where the values of an earlier render won't do.
  const now = React.useRef({ g: initial, over: false });
  /** The bot move being put on the board: it comes through onMove like yours. */
  const placing = React.useRef<string>(undefined);

  const bot = getBot(g.bot)!;
  const mine = toMove(g) === g.side;
  const started = yourMoves(g) > 0;

  const getEngine = () => (engine.current ??= createNativeEngine(1));
  const dropEngine = () => {
    engine.current?.terminate();
    engine.current = null;
  };
  React.useEffect(() => {
    getEngine(); // loads the network while you look at the board
    return () => {
      engine.current?.terminate();
      engine.current = null;
    };
  }, []);

  /** Puts the board back on the game as it stands. */
  const sync = React.useCallback(() => {
    const m = chess.history({ verbose: true }).at(-1);
    board.current?.resetAllHighlightedSquares();
    board.current?.resetBoard(chess.fen(), { lastMove: m ? { from: m.from, to: m.to } : null });
  }, [chess]);

  // The board may have opened on the last move of an opening or an unfinished game: show which it was.
  React.useEffect(() => sync(), [sync]);

  const change = React.useCallback(
    (next: PlayGame) => {
      const over = ending(next, chess);
      now.current = { g: next, over: !!over };
      setG(next);
      setEnd(over);
      setLast(lastOf(next, chess));
      setHint(undefined);
      setStuck(false);
      return over;
    },
    [chess]
  );

  /** A move was played, by you or the bot. */
  const played = React.useCallback(
    (uci: string) => {
      chess.move({ ...sq(uci), promotion: uci[4] });
      const { g } = now.current;
      const next = { ...g, moves: [...g.moves, uci], playedAt: Date.now() };
      const over = change(next);
      if (!over) return savePlay(next);
      finishPlay(next);
      Haptics.notificationAsync(over.outcome === 'lost' ? Haptics.NotificationFeedbackType.Error : Haptics.NotificationFeedbackType.Success).catch(
        () => undefined
      );
    },
    [change, chess]
  );

  // The bot's turn. Anything that changes the game meanwhile (undo, resign, another bot) drops its move.
  React.useEffect(() => {
    if (mine || end || stuck) return;
    let live = true;
    (async () => {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const [uci] = await Promise.all([botMove(getEngine(), getBot(g.bot)!, { ...g, board: chess }), new Promise((r) => setTimeout(r, PAUSE_MS))]);
          if (!live) return;
          if (!uci) throw new Error('no move');
          placing.current = uci;
          await board.current?.move({ ...sq(uci), promotion: uci[4] as never });
          if (!live) return sync(); // resigned, or another bot picked, while the piece was moving
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
          return played(uci);
        } catch {
          if (!live) return;
          dropEngine(); // it can be stopped to free memory: start it again, once
        }
      }
      setStuck(true);
    })();
    return () => {
      live = false;
    };
  }, [g, mine, end, stuck, played, chess, sync]);

  function onMove({ move }: MoveResult) {
    const uci = move.from + move.to + (move.promotion ?? '');
    const { g, over } = now.current;
    if (move.color !== g.side) {
      if (uci !== placing.current) sync(); // a bot piece dragged by hand
      placing.current = undefined;
      return;
    }
    if (over || chess.turn() !== g.side) return sync();
    board.current?.resetAllHighlightedSquares();
    played(uci);
  }

  function undo() {
    const { g, over } = now.current; // the bot may have moved since this was drawn
    const next = takeBack(g);
    if (next === g) return;
    for (let i = next.moves.length; i < g.moves.length; i++) chess.undo();
    change(next);
    sync();
    if (over) reopenPlay(next);
    else savePlay(next);
  }

  /** After resigning: go on from where it stood. */
  function goOn() {
    const next = { ...g, resigned: undefined };
    change(next);
    reopenPlay(next);
  }

  async function showHint() {
    if (hint) return setHint({ ...hint, arrow: true });
    setHinting(true);
    try {
      const { best } = await getEngine().analyse(g.start, HINT_SEARCH.depth, HINT_SEARCH.ms, { moves: g.moves });
      if (now.current.g !== g || !best) return;
      const next = { ...g, hints: g.hints + 1 };
      change(next);
      if (yourMoves(next)) savePlay(next);
      setHint({ uci: best, arrow: false });
      board.current?.highlight({ square: sq(best).from, color: HINT });
    } catch {
      dropEngine(); // the next tap starts it again
    } finally {
      setHinting(false);
    }
  }

  function resign() {
    Alert.alert(
      'Resign this game?',
      worthKeeping(g) ? 'It ends here, and you can review it.' : 'It’s too short to review, so it won’t be saved.',
      [
        { text: 'Keep playing', style: 'cancel' },
        {
          text: 'Resign',
          style: 'destructive',
          onPress: () => {
            const next = { ...now.current.g, resigned: true };
            if (now.current.over) return;
            change(next);
            finishPlay(next);
          },
        },
      ],
      CANCELABLE
    );
  }

  const again = () => startPlay({ bot: g.bot, side: g.side, start: g.start, moves: g.moves.slice(0, g.given), from: g.from }, true);
  const piece = hint && chess.get(sq(hint.uci).from);
  const help = helpUsed(g);
  const fen = chess.fen();
  const said = hint
    ? hint.arrow
      ? 'Follow the arrow.'
      : piece
        ? `Look at your ${NAME[piece.type]} on ${sq(hint.uci).from}.`
        : ''
    : stuck
      ? 'Stockfish stopped. Tap Try again to let the bot move.'
      : !mine
        ? `${bot.name} is thinking…`
        : last?.bot
          ? `${bot.name} played ${last.label}. Your move.`
          : 'Your move.';

  return (
    <View className="flex-1">
      <Stack.Screen options={{ title: g.from?.title ?? `vs ${bot.name}` }} />
      <ScrollView contentContainerClassName="gap-3 px-4 pb-6 pt-1" contentInsetAdjustmentBehavior="never">
        <View className="flex-row items-center gap-3">
          <BotTile bot={bot} size={40} />
          <View className="flex-1">
            <Text className="font-extrabold">{bot.name}</Text>
            <Text className="text-xs text-muted-foreground" numberOfLines={1}>
              {bot.who}
            </Text>
          </View>
          <Side color={g.side === 'w' ? 'b' : 'w'} on={!end && !mine} />
        </View>

        <View style={{ width: size, height: size }} className="self-center overflow-hidden rounded-[6px]">
          <Chessboard
            ref={board}
            boardSize={size}
            fen={firstFen}
            flipped={g.side === 'b'}
            colors={BOARD_COLORS}
            durations={{ move: 140 }}
            gestureEnabled={mine && !end && !hinting}
            onMove={onMove}
          />
          {hint?.arrow && <BoardArrows size={size} flipped={g.side === 'b'} arrows={[{ ...sq(hint.uci), color: GOLD }]} />}
        </View>

        <View className="flex-row items-center gap-3">
          <Text className="flex-1 font-extrabold">You</Text>
          {help && <Text className="text-xs text-muted-foreground">{help}</Text>}
          <Side color={g.side} on={!end && mine} />
        </View>

        {!started && !end && (
          <BotChips
            value={g.bot}
            onChange={(id) => {
              const next = { ...now.current.g, bot: id };
              change(next);
              savePlay(next);
              setPrefs({ bot: id });
            }}
          />
        )}

        {end ? (
          <View className={cn('gap-1 rounded-2xl border-b-4 px-4 py-4', end.outcome === 'won' ? 'border-gold-lip bg-gold/15' : 'border-black/30 bg-secondary')}>
            <Text className={cn('text-2xl font-black', end.outcome === 'won' && 'text-gold')}>{end.title}</Text>
            <Text className="leading-6">{end.detail}</Text>
            {!worthKeeping(g) && <Text className="text-sm text-muted-foreground">Too short to review, so it isn’t saved.</Text>}
            {started && (
              <Button variant="link" className="h-auto justify-start px-0 pt-2" onPress={g.resigned ? goOn : undo}>
                <Text>{g.resigned ? 'Go on playing after all' : 'Take back your last move and go on'}</Text>
              </Button>
            )}
          </View>
        ) : (
          <Card className="gap-2 px-4 py-3">
            <Text className={cn('font-semibold leading-6', hint && 'text-gold')} accessibilityLiveRegion="polite">
              {said}
            </Text>
            {mine && !hinting && <CastleButtons fen={fen} onCastle={(uci) => board.current?.move(sq(uci))} />}
            {g.from?.plan && <Text className="text-sm leading-5 text-muted-foreground">{g.from.plan}</Text>}
          </Card>
        )}
      </ScrollView>

      <Footer>
        {end ? (
          <>
            <Button variant="secondary" className="flex-1" onPress={again}>
              <Text>Play again</Text>
            </Button>
            {worthKeeping(g) && (
              <Button className="flex-1" onPress={() => router.replace({ pathname: '/game/[id]', params: { id: g.id } })}>
                <Text>Review it</Text>
              </Button>
            )}
          </>
        ) : stuck ? (
          <Button className="flex-1" onPress={() => setStuck(false)}>
            <Text>Try again</Text>
          </Button>
        ) : (
          <>
            <Button variant="secondary" className="flex-1 px-2" disabled={!started} onPress={undo}>
              <Icon as={Undo2} size={18} className="text-foreground" />
              <Text>Undo</Text>
            </Button>
            <Button variant="gold" className="flex-1 px-2" disabled={!mine || hinting || hint?.arrow} onPress={showHint}>
              <Icon as={Lightbulb} size={18} className="text-[#2b1d00]" />
              <Text>{hint ? 'Show it' : 'Hint'}</Text>
            </Button>
            <Button variant="secondary" className="flex-1 px-2" disabled={!started} onPress={resign}>
              <Icon as={Flag} size={18} className="text-foreground" />
              <Text>Resign</Text>
            </Button>
          </>
        )}
      </Footer>
    </View>
  );
}

/** Which colour someone plays, lit up when it's their move. */
function Side({ color, on }: { color: 'w' | 'b'; on: boolean }) {
  return (
    <View className={cn('flex-row items-center gap-2 rounded-full px-3 py-1.5', on ? 'bg-primary/20' : 'bg-secondary')}>
      <View className={cn('size-3 rounded-full border', color === 'w' ? 'border-white bg-white' : 'border-muted-foreground bg-black')} />
      <Text className={cn('text-xs font-bold', on ? 'text-primary' : 'text-muted-foreground')}>{color === 'w' ? 'White' : 'Black'}</Text>
    </View>
  );
}
