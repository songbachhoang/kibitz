import { usePuzzle, type Solving } from '@/components/puzzle-board';
import { Controls, Prompt, StageBody, useStageBoard } from '@/components/stage';
import { SkipForward } from 'lucide-react-native';
import * as React from 'react';
import { View } from 'react-native';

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
  ask?: string;
  onSkip?: () => void;
  /** Comes up once there's an outcome. */
  sheet?: React.ReactNode;
  below?: React.ReactNode;
}) {
  const p = usePuzzle({ ...solving, size: useStageBoard() });
  return (
    <StageBody
      still={still}
      prompt={
        <Prompt side={p.solver} eyebrow={eyebrow} title={title}>
          {ask}
        </Prompt>
      }
      board={p.board}
      say={p.say}
      sheet={solving.outcome ? sheet : undefined}
      below={below}
      reads={!!below}
      actions={
        <View className="gap-3">
          {p.castle}
          <Controls items={[...p.controls, ...(onSkip ? [{ label: 'Skip', icon: SkipForward, onPress: onSkip }] : [])]} />
        </View>
      }
    />
  );
}
