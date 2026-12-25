import { Text } from '@/components/ui/text';
import { MOVE_COLOR } from '@/lib/move-badge';
import { forSide } from '@lib/analysis';
import type { MoveClass, PositionEval, Side } from '@lib/types';
import * as React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

/** Your winning chances across the game, with the review's moments marked in their label's colour. */
type Props = { evals: PositionEval[]; side: Side; marks: { ply: number; cls: MoveClass }[]; /** Whose side it is, when it isn't you. */ who?: string };

export function EvalGraph({ evals, side, marks, who = 'you' }: Props) {
  const [w, setW] = React.useState(0);
  const h = 72;
  const pad = 5; // room for a dot at the very top, bottom or end
  const x = (i: number) => pad + (evals.length > 1 ? (i / (evals.length - 1)) * (w - 2 * pad) : 0);
  const y = (i: number) => h - pad - (forSide(evals[i], side) / 100) * (h - 2 * pad);
  return (
    <View className="gap-1" onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <View style={{ height: h }}>
        {w > 0 && (
          <Svg width={w} height={h}>
            <Line x1={pad} y1={h / 2} x2={w - pad} y2={h / 2} stroke="#3a4562" strokeWidth={1} strokeDasharray="4 4" />
            <Polyline points={evals.map((_, i) => `${x(i)},${y(i)}`).join(' ')} fill="none" stroke="#e8edf7" strokeWidth={2.5} strokeLinejoin="round" />
            {marks.map((m) => (
              <Circle key={m.ply} cx={x(m.ply)} cy={y(m.ply)} r={5} fill={MOVE_COLOR[m.cls]} stroke="#151c30" strokeWidth={2} />
            ))}
          </Svg>
        )}
      </View>
      <Text className="text-xs text-muted-foreground">How the game swung: up is good for {who}.</Text>
    </View>
  );
}
