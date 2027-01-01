import { plural } from '@/components/line-ui';
import { Bar } from '@/components/bar';
import { Controls, Prompt, ResultSheet, Stage, StageBody, StageEmpty, useStageBoard, type Said } from '@/components/stage';
import { play } from '@/lib/sound';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { createNativeEngine } from '@/engine/native-engine';
import { useLevel } from '@/lib/level';
import { recordEndgame, useEndgames } from '@/lib/store';
import {
  afterReply,
  afterYourMove,
  ENDGAMES,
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
import { Lightbulb, RotateCcw, Undo2 } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { View } from 'react-native';
import Chessboard, { type ChessboardRef, type MoveResult } from '@/components/chess-board';

// Play an endgame out against Stockfish from its start position. After each of your moves the engine
// scores the position and replies with its best move; the game ends when the goal is reached or lost
// (see `judge` in src/lib/endgames.ts for the rules and thresholds).
type Square = Parameters<ChessboardRef['highlight']>[0]['square'];
const sq = (uci: string) => ({ from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square });
const HINT = 'rgba(255, 200, 61, 0.55)';
/** What the engine thinks, in words and as a bar. */
const VIEW = {
  winning: { text: 'You’re winning', bar: 1, color: '#2ed17a' },
  drawn: { text: 'It’s a draw', bar: 0.5, color: '#ffc83d' },
  losing: { text: 'You’re losing', bar: 0.12, color: '#ff4d57' },
} as const;

export default function PlayEndgameScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const e = getEndgame(id);
  if (!e) return <StageEmpty>This endgame isn't in the school.</StageEmpty>;
  return <Play key={e.id} e={e} />;
}

function Play({ e }: { e: Endgame }) {
  const user = userSide(e);
  const boardSize = useStageBoard(164);
  const board = React.useRef<ChessboardRef>(null);
  const chess = React.useRef(new Chess(e.start));
  const engine = React.useRef<Engine | null>(null);
  const gen = React.useRef(0); // bumped on start again / take back, so a search in flight is ignored
  const [moves, setMoves] = React.useState(0);
  const [score, setScore] = React.useState<Score>();
  const [verdict, setVerdict] = React.useState<Verdict>({ state: 'playing' });
  const [say, setSay] = React.useState<Said>();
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
    setSay(undefined);
    if (v.state === 'playing') return;
    play(v.state === 'success' ? 'done' : 'wrong');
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
    board.current?.resetAllHighlightedSquares();
    setBusy(true);
    setSay({ text: 'Stockfish is thinking…' });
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
      setSay({ text: `Stockfish played ${reply.san}. Your move.` });
    } catch {
      if (gen.current !== g) return;
      // The engine stopped (it can be killed for memory): undo your move and let you play it again.
      engine.current?.terminate();
      engine.current = null;
      while (chess.current.history().length > plies) chess.current.undo();
      setMoves(n - 1);
      sync();
      setSay({ text: 'Stockfish stopped. Play your move again.', tone: 'wrong' });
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
      if (piece) setSay({ text: `Try your ${NAME[piece.type]} on ${from}.`, tone: 'hint' });
    } catch {
      if (gen.current === g) setSay({ text: 'Stockfish stopped. Try the hint again.', tone: 'wrong' });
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
    setSay(undefined);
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
    setBusy(false);
    setSay({ text: 'Taken back. Look for a better move.' });
    board.current?.resetAllHighlightedSquares();
    sync();
  }

  const done = useEndgames();
  // The next one not done yet, your own level's first.
  const level = useLevel();
  const after = ENDGAMES.slice(ENDGAMES.indexOf(e) + 1).concat(ENDGAMES.slice(0, ENDGAMES.indexOf(e)));
  const next = forLevel(after, (x) => ENDGAME_LEVEL[x.id], level).find((x) => !done[x.id]?.doneAt);

  const won = verdict.state === 'success';
  const view = score && outlook(score, e.winCp);
  return (
    <Stage count={moves ? `${plural(moves, 'move')}` : undefined}>
      <StageBody
        still
        prompt={
          <Prompt side={user} eyebrow={e.title} title={`${user === 'w' ? 'White' : 'Black'} to play and ${e.goal === 'win' ? 'win' : 'draw'}`}>
            {moves ? undefined : goalText(e).replace(/^You play \w+\. /, '')}
          </Prompt>
        }
        board={<Chessboard ref={board} boardSize={boardSize} fen={e.start} flipped={user === 'b'} gestureEnabled={playing && !busy} onMove={onMove} />}
        say={say}
        actions={
          <View className="gap-3">
            <View className="gap-1.5">
              <View className="flex-row justify-between">
                <Text className="text-[13px] font-bold text-muted-foreground">
                  {e.goal === 'hold' ? `${plural(Math.max(0, HOLD_MOVES - moves), 'move')} left to hold` : 'Right now'}
                </Text>
                <Text className="text-[13px] font-extrabold" style={{ color: view ? VIEW[view].color : '#8d97ae' }}>
                  {view ? VIEW[view].text : e.goal === 'win' ? 'You’re winning' : 'It’s a draw'}
                </Text>
              </View>
              <Bar
                value={VIEW[view ?? (e.goal === 'win' ? 'winning' : 'drawn')].bar}
                color={VIEW[view ?? (e.goal === 'win' ? 'winning' : 'drawn')].color}
                height={10}
              />
            </View>
            <Controls
              items={[
                { label: 'Hint', icon: Lightbulb, off: busy || say?.tone === 'hint', onPress: showHint },
                { label: 'Take back', icon: Undo2, off: busy || !moves, onPress: takeBack },
                { label: 'Restart', icon: RotateCcw, off: !moves, onPress: startAgain },
              ]}
            />
          </View>
        }
        sheet={
          !playing && (
            <ResultSheet
              grade={won ? 'first-try' : 'wrong'}
              title={won ? `${e.goal === 'win' ? 'Won' : 'Held'} in ${plural(moves, 'move')}!` : 'Not this time'}
              note={verdict.reason}
              next={won ? (next ? 'Next endgame' : 'Finish') : 'Try again'}
              onNext={won ? () => (next ? router.replace(`/endgames/${next.id}`) : router.back()) : startAgain}
              extra={
                <Button variant="secondary" onPress={won ? startAgain : takeBack}>
                  <Text>{won ? 'Play again' : 'Take back'}</Text>
                </Button>
              }
            />
          )
        }
      />
    </Stage>
  );
}
