import { PIECE_IMAGE } from '@/components/board/pieces';
import { BoardArrows } from '@/components/board-arrows';
import { BotChips, BotTile } from '@/components/bot-ui';
import { Captured, takenBy } from '@/components/captured';
import { CastleButtons } from '@/components/castle-buttons';
import Chessboard, { type ChessboardRef, type MoveResult } from '@/components/chess-board';
import { CoachSays } from '@/components/coach';
import { Controls, ResultSheet, Stage, StageBody, StageEmpty, useStageBoard } from '@/components/stage';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { createNativeEngine } from '@/engine/native-engine';
import { useLevel } from '@/lib/level';
import { appear, vanish } from '@/lib/motion';
import { finishPlay, getPlay, reopenPlay, savePlay, setPrefs, startPlay } from '@/lib/play';
import { play as playSound } from '@/lib/sound';
import { BOARD_COLORS } from '@/lib/theme';
import { CANCELABLE, cn } from '@/lib/utils';
import { botMove, getBot } from '@lib/bots';
import { sanWords } from '@lib/levels';
import { boardOf, ending, helpUsed, takeBack, toMove, worthKeeping, yourMoves, type Ending, type PlayGame } from '@lib/play';
import { pliesBefore } from '@lib/pgn';
import { NAME } from '@lib/tactics';
import { plyLabel } from '@lib/traps';
import type { Engine } from '@lib/uci';
import type { Chess, Square } from 'chess.js';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { Flag, Lightbulb, Undo2 } from 'lucide-react-native';
import * as React from 'react';
import { Alert, Image, Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';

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
    return <StageEmpty>This game is over. If it was long enough to review, it’s in your games.</StageEmpty>;
  }
  return <Play initial={game} />;
}

type Last = { label: string; san: string; bot: boolean };
const lastOf = (g: PlayGame, c: Chess): Last | undefined => {
  const m = c.history({ verbose: true }).at(-1);
  return m && { label: plyLabel(pliesBefore(m.before) + 1, m.san), san: m.san, bot: m.color !== g.side };
};

function Play({ initial }: { initial: PlayGame }) {
  const size = useStageBoard(230);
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
  const beginner = useLevel() === 'beginner';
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
      playSound(over.outcome === 'won' ? 'right' : 'done');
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
  const theirs = g.side === 'w' ? 'b' : 'w';
  const said = hint
    ? hint.arrow
      ? 'Follow the arrow.'
      : piece
        ? `Look at your ${NAME[piece.type]} on ${sq(hint.uci).from}.`
        : ''
    : stuck
      ? 'I got stuck. Tap Try again and I’ll move.'
      : !mine
        ? 'Thinking…'
        : last?.bot
          ? `I played ${beginner ? sanWords(last.san) : last.label}. Your move.`
          : 'Your move.';

  return (
    <Stage title={g.from?.title}>
      <StageBody
        prompt={
          <View className="h-[84px] flex-row items-center gap-3 px-4">
            <Turn on={!end && !mine} radius={18}>
              <BotTile bot={bot} size={56} />
            </Turn>
            <View className="flex-1 gap-0.5">
              <View className="flex-row items-center gap-2.5">
                <Text className="text-[17px] font-black">{bot.name}</Text>
                <Captured taken={takenBy(chess, theirs)} by={theirs} />
              </View>
              <Text
                className={cn('text-[15px] leading-5', hint ? 'font-bold text-gold' : 'text-muted-foreground')}
                numberOfLines={2}
                accessibilityLiveRegion="polite">
                {end ? bot.who : said}
              </Text>
            </View>
          </View>
        }
        board={
          <View style={{ width: size, height: size }}>
            <Chessboard ref={board} boardSize={size} fen={firstFen} flipped={g.side === 'b'} gestureEnabled={mine && !end && !hinting} onMove={onMove}>
              {hint?.arrow && <BoardArrows size={size} flipped={g.side === 'b'} arrows={[{ ...sq(hint.uci), color: GOLD }]} />}
            </Chessboard>
          </View>
        }
        say={null}
        below={
          <View className="gap-4">
            <View className="-mt-1.5 flex-row items-center gap-3">
              <Turn on={!end && mine} radius={14}>
                <View
                  style={{ backgroundColor: g.side === 'w' ? BOARD_COLORS.black : BOARD_COLORS.white, borderCurve: 'continuous' }}
                  className="size-10 items-center justify-center rounded-[11px]">
                  <Image source={PIECE_IMAGE[`${g.side}k`]} style={{ width: 34, height: 34 }} fadeDuration={0} />
                </View>
              </Turn>
              <Text className="text-[17px] font-black">You</Text>
              <Captured taken={takenBy(chess, g.side)} by={g.side} />
              {help && <Text className="flex-1 text-right text-[13px] text-muted-foreground">{help}</Text>}
            </View>
            {!end && mine && !hinting && <CastleButtons fen={fen} onCastle={(uci) => board.current?.move(sq(uci))} />}
            {!started && !end && (
              <Animated.View entering={appear} exiting={vanish}>
                <BotChips
                  value={g.bot}
                  onChange={(id) => {
                    const next = { ...now.current.g, bot: id };
                    change(next);
                    savePlay(next);
                    setPrefs({ bot: id });
                  }}
                />
              </Animated.View>
            )}
            {g.from?.plan && !end && (
              <CoachSays>
                <Text className="text-[15px] leading-[21px]">{g.from.plan}</Text>
              </CoachSays>
            )}
          </View>
        }
        actions={
          stuck ? (
            <Button onPress={() => setStuck(false)}>
              <Text>Try again</Text>
            </Button>
          ) : (
            <Controls
              items={[
                { label: 'Undo', icon: Undo2, off: !started, onPress: undo },
                { label: hint ? 'Show it' : 'Hint', icon: Lightbulb, off: !mine || hinting || !!hint?.arrow, onPress: () => void showHint() },
                { label: 'Resign', icon: Flag, off: !started, onPress: resign },
              ]}
            />
          )
        }
        sheet={
          end && (
            <ResultSheet
              grade={end.outcome === 'won' ? 'first-try' : end.outcome === 'drew' ? 'revealed' : 'wrong'}
              face={<BotTile bot={bot} size={48} />}
              title={end.title}
              note={end.detail}
              next={worthKeeping(g) ? 'Review it' : 'Play again'}
              onNext={worthKeeping(g) ? () => router.replace({ pathname: '/game/[id]', params: { id: g.id } }) : again}
              extra={
                worthKeeping(g) ? (
                  <Button variant="secondary" onPress={again}>
                    <Text>Play again</Text>
                  </Button>
                ) : undefined
              }>
              {!worthKeeping(g) && <Text className="text-[13px] text-foreground/70">Too short to review, so it isn’t saved.</Text>}
              {started && (
                <Pressable
                  onPress={g.resigned ? goOn : undo}
                  accessibilityRole="button"
                  hitSlop={8}
                  className="flex-row items-center gap-1.5 self-start pb-1 active:opacity-60">
                  <Undo2 size={17} strokeWidth={2.5} color="#c3cbdd" />
                  <Text className="text-[15px] font-extrabold text-foreground/80">{g.resigned ? 'Go on playing after all' : 'Take back your last move'}</Text>
                </Pressable>
              )}
            </ResultSheet>
          )
        }
      />
    </Stage>
  );
}

/** A green ring round whoever is to move. */
function Turn({ on, radius, children }: { on: boolean; radius: number; children: React.ReactNode }) {
  return (
    <View style={{ borderRadius: radius, borderCurve: 'continuous', borderWidth: 2.5, padding: 2, borderColor: on ? '#2ed17a' : 'transparent' }}>
      {children}
    </View>
  );
}
