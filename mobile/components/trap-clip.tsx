import Chessboard, { type ChessboardRef } from '@/components/chess-board';
import { Controls, Prompt, Stage, StageBody, useStageBoard } from '@/components/stage';
import { CLIP_WORDS, clipMoves } from '@lib/trap-clips';
import { trapLine, type Trap } from '@lib/traps';
import type { Square } from 'chess.js';
import { Pause, Play, RotateCcw, SkipForward, X } from 'lucide-react-native';
import * as React from 'react';
import { Pressable, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

// A trap played out on the board, like its video. `lead` stops at the mistake and hands over to the
// puzzle; `all` goes on to the end of the trap. Tap the board to pause.

const FIRST = 900; // before the first move, to take in the words
const EACH = 650;
const MISTAKE = 1100; // before and after the mistake, so it's seen
const sq = (uci: string) => ({ from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square });

export function TrapClip({ trap, part, onDone }: { trap: Trap; part: 'lead' | 'all'; onDone: () => void }) {
  const size = useStageBoard();
  const { moves, lead } = React.useMemo(() => clipMoves(trap), [trap]);
  const board = React.useRef<ChessboardRef>(null);
  const still = useReducedMotion();
  const [at, setAt] = React.useState(0); // moves played
  const [paused, setPaused] = React.useState(false);
  const moving = React.useRef(false);
  const alive = React.useRef(true);
  const to = part === 'lead' ? lead : moves.length;
  const ended = at >= to;
  const last = moves[at - 1];
  const words = CLIP_WORDS[trap.id];

  React.useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const done = React.useEffectEvent(onDone);
  React.useEffect(() => {
    if (paused) return;
    if (ended) {
      // The mistake is on the board: a moment to see it, then the puzzle. The whole trap waits on its last position.
      if (part === 'all') return;
      const t = setTimeout(done, MISTAKE);
      return () => clearTimeout(t);
    }
    const t = setTimeout(
      async () => {
        if (moving.current) return;
        moving.current = true;
        const m = moves[at];
        if (still) board.current?.resetBoard(m.after, { lastMove: sq(m.uci) });
        else await board.current?.move({ ...sq(m.uci), promotion: m.uci[4] as never });
        moving.current = false;
        if (alive.current) setAt(at + 1);
      },
      at === 0 ? FIRST : at === lead || at === lead - 1 ? MISTAKE : EACH
    );
    return () => clearTimeout(t);
  }, [at, paused, ended, part, moves, lead, still]);

  function again() {
    board.current?.resetBoard(moves[0].before, { lastMove: null });
    setPaused(false);
    setAt(0);
  }

  const said = part === 'all' && ended ? words.end : at <= lead ? words.tempt : 'The punish';
  return (
    <Stage follows={part === 'all'} done={at} total={to} count={`${at}/${to}`}>
      <StageBody
        prompt={<Prompt side={trapLine(trap).trapper} eyebrow={trap.name} title={said} />}
        board={
          <Pressable
            onPress={() => !ended && setPaused((p) => !p)}
            accessibilityRole="button"
            accessibilityLabel={ended ? 'The board' : paused ? 'Play the moves' : 'Pause the moves'}>
            <View pointerEvents="none">
              <Chessboard
                ref={board}
                boardSize={size}
                fen={moves[0].before}
                flipped={trapLine(trap).trapper === 'b'}
                gestureEnabled={false}
                durations={{ move: 220 }}
                badge={at === lead && last ? { square: last.uci.slice(2, 4), mark: 'wrong' } : undefined}
              />
            </View>
          </Pressable>
        }
        say={{
          text: last ? `${last.label}${at === lead ? '??' : ''}` : `This one comes up in the ${trap.opening.split(':')[0]}.`,
          tone: at === lead ? 'wrong' : undefined,
        }}
        actions={
          <Controls
            items={[
              ended
                ? { label: 'Watch again', icon: RotateCcw, onPress: again }
                : { label: paused ? 'Play' : 'Pause', icon: paused ? Play : Pause, onPress: () => setPaused((p) => !p) },
              { label: part === 'lead' ? 'Skip' : 'Close', icon: part === 'lead' ? SkipForward : X, onPress: onDone },
            ]}
          />
        }
      />
    </Stage>
  );
}
