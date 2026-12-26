import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { sanWords } from '@lib/levels';
import type { Scenario, ScenarioKind } from '@lib/scenarios';
import { plyLabel } from '@lib/traps';
import type { Square } from 'chess.js';
import * as Haptics from 'expo-haptics';
import { Crosshair, Play, RotateCcw, Sparkles, TriangleAlert } from 'lucide-react-native';
import * as React from 'react';
import { Pressable, View } from 'react-native';
import type { ChessboardRef } from '@/components/chess-board';

// "If you play this, then that": a line from the engine played out on the review's board.

/** The line on the board, how far into it, and whether it's playing by itself. */
export type Scene = { s: Scenario; step: number; playing: boolean };
export type BoardPosition = { fen: string; lastMove?: { from: string; to: string } };

const squares = (m?: { from: string; to: string }) => (m ? { from: m.from as Square, to: m.to as Square } : null);

/**
 * Keeps a board on `base`, or on the scenario being played. `base` must be the same object until the
 * board should go back to it (memoize it).
 */
export function useScene(board: React.RefObject<ChessboardRef | null>, base: BoardPosition) {
  const [scene, setScene] = React.useState<Scene | null>(null);
  const shown = React.useRef<{ s?: Scenario; step: number }>({ step: 0 });

  React.useEffect(() => {
    if (!scene) {
      shown.current = { step: 0 };
      board.current?.resetBoard(base.fen, { lastMove: squares(base.lastMove) });
      return;
    }
    const m = scene.step > 0 ? scene.s.moves[scene.step - 1] : undefined;
    const prev = shown.current;
    // One step forward animates the move; anything else jumps there.
    if (m && prev.s === scene.s && prev.step === scene.step - 1) board.current?.move({ ...squares(m)!, promotion: m.promotion as never });
    else board.current?.resetBoard(m ? m.after : scene.s.start, { lastMove: squares(m) });
    shown.current = { s: scene.s, step: scene.step };
  }, [board, base, scene]);

  // Plays the scenario through on its own, a move a second.
  React.useEffect(() => {
    if (!scene?.playing || scene.step >= scene.s.moves.length) return;
    const t = setTimeout(() => setScene((x) => x && { ...x, step: x.step + 1 }), scene.step === 0 ? 450 : 950);
    return () => clearTimeout(t);
  }, [scene]);

  return [scene, setScene] as const;
}

const SCENE_LOOK: Record<ScenarioKind, { color: string; icon: typeof Play }> = {
  played: { color: '#ff4d57', icon: TriangleAlert },
  better: { color: '#2ed17a', icon: Sparkles },
  threat: { color: '#ffc83d', icon: Crosshair },
};

/** A "what if" line to play on the board, as a button under the note. */
/** `words`: for a player just starting, where the line ends up instead of its notation. */
export function ScenarioButton({ scenario, words, onPress }: { scenario: Scenario; words?: boolean; onPress: () => void }) {
  const text = words ? `In the end, ${scenario.outcome}` : scenario.text;
  const look = SCENE_LOOK[scenario.kind];
  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => undefined);
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={`${scenario.title}: ${text}`}
      className="flex-row items-center gap-3 rounded-xl bg-secondary px-3 py-2.5 active:opacity-70">
      <View style={{ backgroundColor: look.color }} className="size-8 items-center justify-center rounded-lg">
        <Icon as={look.icon} size={16} className="text-[#0b1020]" />
      </View>
      <View className="flex-1">
        <Text className="font-bold">{scenario.title}</Text>
        <Text className="text-xs text-muted-foreground" numberOfLines={1}>
          {text}
        </Text>
      </View>
      <Icon as={Play} size={16} className="text-muted-foreground" />
    </Pressable>
  );
}

const said = (san: string) => {
  const w = sanWords(san);
  return `${w.charAt(0).toUpperCase()}${w.slice(1)}`;
};

/** The line being played on the board: its moves (tap one to jump there), where it ends, and a way back. */
export function ScenarioCard({
  scene,
  words,
  onStep,
  onReplay,
  onClose,
}: {
  scene: Scene;
  /** For a player just starting: says each move as it's played. */
  words?: boolean;
  onStep: (n: number) => void;
  /** Buttons under the line; leave both out where the screen has its own. */
  onReplay?: () => void;
  onClose?: () => void;
}) {
  const { s, step } = scene;
  const look = SCENE_LOOK[s.kind];
  const done = step >= s.moves.length;
  return (
    <Card className="gap-3 px-4 py-4" style={{ borderLeftWidth: 4, borderLeftColor: look.color }}>
      <View className="flex-row items-center gap-3">
        <View style={{ backgroundColor: look.color }} className="size-8 items-center justify-center rounded-lg">
          <Icon as={look.icon} size={16} className="text-[#0b1020]" />
        </View>
        <Text className="flex-1 text-lg font-black">{s.title}</Text>
      </View>
      <View className="flex-row flex-wrap gap-1.5">
        {s.moves.map((m, i) => {
          const ply = s.fromPly + i;
          const label = i === 0 || ply % 2 === 1 ? plyLabel(ply, m.san) : m.san;
          const on = step === i + 1;
          return (
            <Pressable
              key={i}
              onPress={() => onStep(i + 1)}
              className={cn('rounded-lg px-2 py-1', on ? 'bg-foreground' : i < step ? 'bg-secondary' : 'bg-secondary/40')}>
              <Text className={cn('font-bold', on ? 'text-background' : i < step ? 'text-foreground' : 'text-muted-foreground')}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
      {words && !done ? (
        <Text className="font-semibold">{step ? said(s.moves[step - 1].san) : ' '}</Text>
      ) : (
        <Text className={cn('font-bold', done ? '' : 'opacity-0')} style={{ color: look.color }}>
          Then {s.outcome}.
        </Text>
      )}
      {onReplay && onClose && (
        <View className="flex-row gap-2">
          <Button variant="secondary" size="sm" className="flex-1" onPress={onReplay}>
            <Icon as={RotateCcw} size={16} className="text-foreground" />
            <Text>Replay</Text>
          </Button>
          <Button variant="outline" size="sm" className="flex-1" onPress={onClose}>
            <Text>Back to the game</Text>
          </Button>
        </View>
      )}
    </Card>
  );
}
