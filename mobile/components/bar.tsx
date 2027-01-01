import { cn } from '@/lib/utils';
import * as React from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

/**
 * A progress bar that grows to its new length instead of jumping there. Empty when nothing's done.
 * `value` from 0 to 1.
 */
export function Bar({ value, color = '#2ed17a', height = 8, className, label }: { value: number; color?: string; height?: number; className?: string; label?: string }) {
  const to = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  const [width, setWidth] = React.useState(0);
  const at = useSharedValue(to);
  React.useEffect(() => {
    at.value = withTiming(to, { duration: 450, easing: Easing.out(Easing.cubic) });
  }, [to, at]);
  // Never shorter than it's high, so the first bit of progress is a dot and not a sliver.
  const fill = useAnimatedStyle(() => ({ width: at.value <= 0 ? 0 : Math.max(height, at.value * width) }));
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ height, borderRadius: height / 2 }}
      className={cn('overflow-hidden bg-white/10', className)}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(to * 100) }}>
      <Animated.View style={[{ height, borderRadius: height / 2, backgroundColor: color }, fill]}>
        {height >= 10 && to * width > height * 2.5 && (
          <View style={{ position: 'absolute', left: height * 0.4, right: height * 0.4, top: height * 0.22, height: height * 0.24, borderRadius: height }} className="bg-white/30" />
        )}
      </Animated.View>
    </View>
  );
}
