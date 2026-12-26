import { BOARD_COLORS } from '@/components/puzzle-board';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { createNativeEngine } from '@/engine/native-engine';
import { useLevel } from '@/lib/level';
import { recordEndgame, useEndgames } from '@/lib/store';
import {
  afterReply,
  afterYourMove,
  ENDGAMES,
  formatScore,
  getEndgame,
  goalText,
  HOLD_MOVES,
  outlook,
  PLAY_DEPTH,
  userSide,
  type Endgame,
  type Score,
  type Verdict,
} from '@lib/endgames';
import { ENDGAME_LEVEL, forLevel } from '@lib/levels';
import { NAME } from '@lib/tactics';
import type { Engine } from '@lib/uci';
import { Chess } from 'chess.js';
import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import Chessboard, { type ChessboardRef, type MoveResult } from '@/components/chess-board';

// Play an endgame out against Stockfish from its start position. After each of your moves the engine
// scores the position and replies with its best move; the game ends when the goal is reached or lost
// (see `judge` in src/lib/endgames.ts for the rules and thresholds).
type Square = Parameters<ChessboardRef['highlight']>[0]['square'];
const sq = (uci: string) => ({ from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square });
const HINT = 'rgba(255, 200, 61, 0.55)';
const OUTLOOK = { winning: "you're winning", drawn: 'a draw', losing: "you're losing" } as const;

export default function PlayEndgameScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const e = getEndgame(id);
  if (!e) {
    return (
      <View className="flex-1 items-center justify-center p-6">
        <Stack.Screen options={{ title: 'Endgame' }} />
        <Text className="text-muted-foreground">This endgame isn't in the school.</Text>
      </View>
    );
  }
  return <Play key={e.id} e={e} />;
}

function Play({ e }: { e: Endgame }) {
  const user = userSide(e);
  const { width } = useWindowDimensions();
  const boardSize = Math.floor((width - 32) / 8) * 8;
  const board = React.useRef<ChessboardRef>(null);
  const chess = React.useRef(new Chess(e.start));
  const engine = React.useRef<Engine | null>(null);
  const gen = React.useRef(0); // bumped on start again / take back, so a search in flight is ignored
  const [moves, setMoves] = React.useState(0);
  const [score, setScore] = React.useState<Score>();
  const [verdict, setVerdict] = React.useState<Verdict>({ state: 'playing' });
  const [message, setMessage] = React.useState<string>();
  const [hint, setHint] = React.useState<string>();
  const [busy, setBusyState] = React.useState(false);
  const busyRef = React.useRef(false); // read in onMove, which can fire before a re-render
  const setBusy = (b: boolean) => {
    busyRef.current = b;
    setBusyState(b);
  };
  const playing = verdict.state === 'playing';
  // onMove reads these through refs: the board may call a handler from an earlier render.
  const movesRef = React.useRef(0);
  const playingRef = React.useRef(true);
  React.useLayoutEffect(() => {
    movesRef.current = moves;
    playingRef.current = playing;
  });

  const getEngine = () => (engine.current ??= createNativeEngine(1));
  React.useEffect(() => {
    getEngine(); // start loading the network while you read the position
    return () => {
      engine.current?.terminate();
      engine.current = null;
    };
  }, []);

  function finish(v: Verdict, n: number) {
    setVerdict(v);
    setMessage(undefined);
    if (v.state === 'playing') return;
    recordEndgame(e.id, v.state === 'success', n);
    Haptics.notificationAsync(v.state === 'success' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error);
  }

  /** Puts the board back on the game as it stands (after a take back, or if they drift apart). */
  function sync() {
    const last = chess.current.history({ verbose: true }).at(-1);
    board.current?.resetBoard(chess.current.fen(), { lastMove: last ? sq(last.from + last.to) : null });
  }

  async function onMove({ move }: MoveResult) {
    if (move.color !== user || busyRef.current || !playingRef.current) return; // the engine's replies come through here too
    const g = gen.current;
    let mine;
    try {
      mine = chess.current.move({ from: move.from, to: move.to, promotion: move.promotion });
    } catch {
      sync();
      return;
    }
    const n = movesRef.current + 1;
    const plies = chess.current.history().length - 1; // before your move, to undo back to
    setMoves(n);
    setHint(undefined);
    board.current?.resetAllHighlightedSquares();
    setBusy(true);
    setMessage('Stockfish is thinking…');
    try {
      const turn = await afterYourMove(e, chess.current, getEngine(), { promoted: !!mine.promotion, userMoves: n });
      if (gen.current !== g) return;
      if (turn.score) setScore(turn.score);
      if (turn.verdict.state !== 'playing') return finish(turn.verdict, n);
      if (!turn.reply) throw new Error('no reply');
      const reply = chess.current.move({ ...sq(turn.reply), promotion: turn.reply[4] ?? 'q' });
      await board.current?.move({ ...sq(turn.reply), promotion: reply.promotion });
      if (gen.current !== g) return;
      const v = afterReply(e, chess.current, n);
      if (v.state !== 'playing') return finish(v, n);
      setMessage(`Stockfish played ${reply.san}. Your move.`);
    } catch {
      if (gen.current !== g) return;
      // The engine stopped (it can be killed for memory): undo your move and let you play it again.
      engine.current?.terminate();
      engine.current = null;
      while (chess.current.history().length > plies) chess.current.undo();
      setMoves(n - 1);
      sync();
      setMessage('Stockfish stopped. Play your move again.');
    } finally {
      if (gen.current === g) setBusy(false);
    }
  }

  async function showHint() {
    const g = gen.current;
    setBusy(true);
    try {
      const r = await getEngine().analyse(chess.current.fen(), PLAY_DEPTH);
      if (gen.current !== g || !r.best) return;
      const { from } = sq(r.best);
      const piece = chess.current.get(from);
      board.current?.highlight({ square: from, color: HINT });
      if (piece) setHint(`Stockfish would move your ${NAME[piece.type]} on ${from}.`);
    } catch {
      if (gen.current === g) setMessage('Stockfish stopped. Try the hint again.');
      engine.current = null;
    } finally {
      if (gen.current === g) setBusy(false);
    }
  }

  function startAgain() {
    gen.current++;
    chess.current = new Chess(e.start);
    setMoves(0);
    setScore(undefined);
    setVerdict({ state: 'playing' });
    setMessage(undefined);
    setHint(undefined);
    setBusy(false);
    board.current?.resetAllHighlightedSquares();
    board.current?.resetBoard(e.start, { lastMove: null });
  }

  /** After a failure: back to before your last move, to find a better one. */
  function takeBack() {
    gen.current++;
    const c = chess.current;
    if (c.turn() === user && c.history().length) c.undo(); // the engine's reply
    if (c.history().length) c.undo(); // your move
    setMoves((m) => Math.max(0, m - 1));
    setScore(undefined);
    setVerdict({ state: 'playing' });
    setHint(undefined);
    setBusy(false);
    setMessage('Taken back. Look for a better move.');
    board.current?.resetAllHighlightedSquares();
    sync();
  }

  const done = useEndgames();
  // The next one not done yet, your own level's first.
  const level = useLevel();
  const after = ENDGAMES.slice(ENDGAMES.indexOf(e) + 1).concat(ENDGAMES.slice(0, ENDGAMES.indexOf(e)));
  const next = forLevel(after, (x) => ENDGAME_LEVEL[x.id], level).find((x) => !done[x.id]?.doneAt);

  return (
    <>
      <Stack.Screen options={{ title: e.title }} />
      <ScrollView contentContainerClassName="gap-4 p-4 pb-12" contentInsetAdjustmentBehavior="automatic">
        <View className="gap-1">
          <Text className="text-[13px] font-extrabold uppercase tracking-widest text-muted-foreground">
            {e.group} · {e.goal === 'win' ? 'win it' : 'hold it'}
          </Text>
          <Text className="text-2xl font-black tracking-tight">
            {user === 'w' ? 'White' : 'Black'} to play and {e.goal === 'win' ? 'win' : 'draw'}
          </Text>
          <Text className="text-sm text-muted-foreground">{goalText(e)}</Text>
        </View>

        <View className="flex-row justify-between">
          <Text className="text-sm tabular-nums text-muted-foreground">
            Move {moves}
            {e.goal === 'hold' && playing ? ` · ${Math.max(0, HOLD_MOVES - moves)} to hold` : ''}
          </Text>
          {score && (
            <Text className="text-sm tabular-nums text-muted-foreground">
              Stockfish {formatScore(score)}: {OUTLOOK[outlook(score, e.winCp)]}
            </Text>
          )}
        </View>

        <View className="items-center">
          <Chessboard
            ref={board}
            boardSize={boardSize}
            fen={e.start}
            flipped={user === 'b'}
            gestureEnabled={playing && !busy}
            colors={BOARD_COLORS}
            durations={{ move: 120 }}
            onMove={onMove}
          />
        </View>

        {message && <Text className="text-center text-sm text-muted-foreground">{message}</Text>}
        {hint && <Text className="text-center text-sm">{hint}</Text>}

        {playing ? (
          <View className="flex-row gap-2">
            <Button variant="outline" className="flex-1" disabled={busy || !!hint} onPress={showHint}>
              <Text>Hint</Text>
            </Button>
            <Button variant="outline" className="flex-1" disabled={moves === 0} onPress={startAgain}>
              <Text>Start again</Text>
            </Button>
          </View>
        ) : (
          <Card className="gap-2 py-4">
            <CardHeader className="px-4">
              <View className="flex-row items-center justify-between">
                <CardTitle>
                  {verdict.state === 'success' ? (e.goal === 'win' ? 'You won it' : 'You held it') : 'Not this time'}
                </CardTitle>
                <Badge className="bg-secondary">
                  <Text className="text-foreground">
                    {verdict.state === 'success' ? `${e.goal === 'win' ? 'Won' : 'Held'} in ${moves}` : `After ${moves} ${moves === 1 ? 'move' : 'moves'}`}
                  </Text>
                </Badge>
              </View>
              <CardDescription>{verdict.reason}</CardDescription>
            </CardHeader>
            <CardContent className="flex-row gap-2 px-4">
              {verdict.state === 'failed' ? (
                <>
                  <Button variant="outline" className="flex-1" onPress={takeBack}>
                    <Text>Take back</Text>
                  </Button>
                  <Button className="flex-1" onPress={startAgain}>
                    <Text>Try again</Text>
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="outline" className="flex-1" onPress={startAgain}>
                    <Text>Play again</Text>
                  </Button>
                  <Button className="flex-1" onPress={() => (next ? router.push(`/endgames/${next.id}`) : router.back())}>
                    <Text>{next ? 'Next endgame' : 'Back'}</Text>
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        )}
      </ScrollView>
    </>
  );
}
