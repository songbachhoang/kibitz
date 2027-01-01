import { Text } from '@/components/ui/text';
import { pop } from '@/lib/motion';
import { MOVE_COLOR, MOVE_GLYPH } from '@/lib/move-badge';
import { forSide } from '@lib/analysis';
import type { MoveClass, PositionEval, Side } from '@lib/types';
import * as React from 'react';
import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { ClipPath, Defs, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

type Mark = { ply: number; cls: MoveClass };
type Props = {
  evals: PositionEval[];
  side: Side;
  marks: Mark[];
  /** Whose side it is, when it isn't you. */
  who?: string;
  onMark?: (ply: number) => void;
};

const H = 116;
const PAD = 14; // room for a mark at the very top, bottom or end
const DOT = 24;

/** Your winning chances across the game: green above the middle, red under it, with the moments to tap. */
export function EvalGraph({ evals, side, marks, who = 'you', onMark }: Props) {
  const [w, setW] = React.useState(0);
  const id = React.useId();
  const x = (i: number) => PAD + (evals.length > 1 ? (i / (evals.length - 1)) * (w - 2 * PAD) : 0);
  const y = (i: number) => H - PAD - (forSide(evals[i], side) / 100) * (H - 2 * PAD);
  const mid = H / 2;
  const line = React.useMemo(() => (w ? smooth(evals.map((_, i) => [x(i), y(i)])) : ''), [evals, side, w]); // eslint-disable-line react-hooks/exhaustive-deps
  const area = `${line} L${x(evals.length - 1)},${mid} L${x(0)},${mid} Z`;
  return (
    <View className="gap-2">
      <View style={{ height: H, borderCurve: 'continuous' }} className="overflow-hidden rounded-2xl bg-[#0f1526]" onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        {w > 0 && (
          <Svg width={w} height={H} accessible={false}>
            <Defs>
              <LinearGradient id={`${id}up`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#2ed17a" stopOpacity={0.55} />
                <Stop offset="1" stopColor="#2ed17a" stopOpacity={0.12} />
              </LinearGradient>
              <LinearGradient id={`${id}down`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#ff4d57" stopOpacity={0.12} />
                <Stop offset="1" stopColor="#ff4d57" stopOpacity={0.55} />
              </LinearGradient>
              <ClipPath id={`${id}top`}>
                <Rect x={0} y={0} width={w} height={mid} />
              </ClipPath>
              <ClipPath id={`${id}bottom`}>
                <Rect x={0} y={mid} width={w} height={mid} />
              </ClipPath>
            </Defs>
            <G clipPath={`url(#${id}top)`}>
              <Path d={area} fill={`url(#${id}up)`} />
              <Path d={line} fill="none" stroke="#2ed17a" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
            </G>
            <G clipPath={`url(#${id}bottom)`}>
              <Path d={area} fill={`url(#${id}down)`} />
              <Path d={line} fill="none" stroke="#ff4d57" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
            </G>
            <Line x1={0} y1={mid} x2={w} y2={mid} stroke="#3a4562" strokeWidth={1.5} />
          </Svg>
        )}
        {w > 0 &&
          // Left to right, as the game went.
          [...marks].sort((a, b) => a.ply - b.ply).map((m, i) => (
            <Animated.View key={m.ply} entering={pop(250 + i * 90)} style={{ position: 'absolute', left: x(m.ply) - DOT / 2, top: Math.max(3, Math.min(H - DOT - 3, y(m.ply) - DOT / 2)) }}>
              <Pressable
                onPress={() => onMark?.(m.ply)}
                disabled={!onMark}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={`Move ${Math.ceil(m.ply / 2)}`}
                style={{ width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: MOVE_COLOR[m.cls], borderWidth: 2.5, borderColor: '#0f1526' }}
                className="items-center justify-center active:scale-110">
                <Text allowFontScaling={false} style={{ fontSize: 10.5, lineHeight: 13 }} className="font-black text-[#0b1020]">
                  {MOVE_GLYPH[m.cls]}
                </Text>
              </Pressable>
            </Animated.View>
          ))}
      </View>
      <View className="flex-row justify-between px-1">
        <Text className="text-[13px] text-muted-foreground">Start</Text>
        <Text className="text-[13px] text-muted-foreground">Green is good for {who}</Text>
        <Text className="text-[13px] text-muted-foreground">End</Text>
      </View>
    </View>
  );
}

/** A curve through every point that never swings past them (monotone cubic). */
function smooth(p: number[][]): string {
  if (p.length < 2) return p.length ? `M${p[0][0]},${p[0][1]}` : '';
  const slope = p.slice(1).map((q, i) => (q[1] - p[i][1]) / (q[0] - p[i][0] || 1));
  const m = p.map((_, i) => {
    if (i === 0) return slope[0];
    if (i === p.length - 1) return slope[i - 1];
    return slope[i - 1] * slope[i] <= 0 ? 0 : (2 * slope[i - 1] * slope[i]) / (slope[i - 1] + slope[i]);
  });
  return p.slice(1).reduce((d, q, i) => {
    const h = (q[0] - p[i][0]) / 3;
    return `${d} C${p[i][0] + h},${p[i][1] + m[i] * h} ${q[0] - h},${q[1] - m[i + 1] * h} ${q[0]},${q[1]}`;
  }, `M${p[0][0]},${p[0][1]}`);
}
