import { usePuzzle, type Solving } from '@/components/puzzle-board';
import { Controls, Prompt, StageBody, useStageBoard } from '@/components/stage';
import { useLevel } from '@/lib/level';
import { inPlainWords } from '@lib/moments';
import { pliesBefore } from '@lib/pgn';
import { plyLabel } from '@lib/traps';
import { Chess } from 'chess.js';
import { RotateCcw, SkipForward } from 'lucide-react-native';
import * as React from 'react';
import { Pressable, View } from 'react-native';

type Step = { before: string; uci: string };

/** The answer in words or notation: its first move, and what comes after. */
function told(steps: Step[], beginner: boolean) {
  const sans = steps.map((s) => new Chess(s.before).move({ from: s.uci.slice(0, 2), to: s.uci.slice(2, 4), promotion: s.uci[4] }).san);
  if (beginner) {
    const words = sans.filter((_, i) => i % 2 === 0).map(inPlainWords); // yours
    return { first: words[0].charAt(0).toUpperCase() + words[0].slice(1), rest: words[1] && `Then ${words.slice(1, 3).join(', then ')}.` };
  }
  const ply = pliesBefore(steps[0].before);
  const label = (san: string, i: number) => ((ply + i) % 2 === 0 ? plyLabel(ply + i + 1, san) : san);
  return { first: plyLabel(ply + 1, sans[0]), rest: sans.length > 1 ? sans.map(label).slice(1).join(' ') : undefined };
}

/** One puzzle on the stage: what's asked, its board, hint, answer and skip, then how it went. Key it by puzzle id. */
export function PuzzleStage({
  still,
  eyebrow,
  title,
  ask,
  onSkip,
  sheet,
  below,
  ...solving
}: Omit<Solving, 'size'> & {
  still?: boolean;
  eyebrow?: string;
  title: string;
  /** What the coach says before you try. */
  ask?: string;
  onSkip?: () => void;
  /** Comes up once there's an outcome. */
  sheet?: React.ReactNode;
  below?: React.ReactNode;
}) {
  const p = usePuzzle({ ...solving, size: useStageBoard() });
  const beginner = useLevel() === 'beginner';
  const answer = React.useMemo(() => (solving.outcome ? told(p.steps, beginner) : undefined), [solving.outcome, p.steps, beginner]);
  return (
    <StageBody
      still={still}
      prompt={
        answer ? (
          <Prompt
            side={p.solver}
            eyebrow="The answer"
            title={answer.first}
            right={
              <Pressable
                onPress={p.replay}
                disabled={p.busy}
                accessibilityRole="button"
                accessibilityLabel="Watch the answer again"
                className="size-11 items-center justify-center rounded-full bg-secondary active:opacity-70">
                <RotateCcw size={20} strokeWidth={2.5} color="#c3cbdd" />
              </Pressable>
            }>
            {answer.rest}
          </Prompt>
        ) : (
          <Prompt side={p.solver} eyebrow={eyebrow} title={title} />
        )
      }
      board={p.board}
      say={p.say ?? (ask ? { text: ask } : undefined)}
      sheet={solving.outcome ? sheet : undefined}
      below={below}
      actions={
        <View className="gap-3">
          {p.castle}
          <Controls items={[...p.controls, ...(onSkip ? [{ label: 'Skip', icon: SkipForward, onPress: onSkip }] : [])]} />
        </View>
      }
    />
  );
}
