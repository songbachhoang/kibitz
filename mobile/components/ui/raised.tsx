import { cn } from '@/lib/utils';
import * as Haptics from 'expo-haptics';
import * as React from 'react';
import { Pressable, View, type GestureResponderEvent, type PressableProps, type ViewProps } from 'react-native';

// Things you can press look like keys: a face standing on a darker lip that follows its rounded corners.
// Pressing sinks the face into the lip. The lip is a shadow without blur, and takes its own room below, so
// nothing around it moves.

/** Lip colours, by the face standing on them. */
export const LIP = {
  primary: '#1a9152',
  gold: '#c7830e',
  destructive: '#a92d36',
  secondary: '#151c2e',
  outline: '#2b3550',
  card: '#0b0f1a',
  blue: '#2f55ad',
  // Under tinted panels.
  primarySoft: '#1c6a45',
  goldSoft: '#8a6212',
  redSoft: '#7c2a35',
};
export type Lip = keyof typeof LIP;

export type RaisedProps = PressableProps &
  React.RefAttributes<View> & {
    className?: string;
    lip?: Lip;
    /** How far the face stands above, in points. */
    depth?: number;
    /** The tap felt when pressed: a click for buttons, a tick for cards and rows. */
    feel?: 'click' | 'tick' | 'none';
  };

/** A pressable key. Pass its face (background, radius, padding) in `className`. */
export function Raised({ lip = 'card', depth = 4, feel = 'tick', className, style, onPressIn, onPressOut, onPress, disabled, ...props }: RaisedProps) {
  // Down the instant it's touched. A quick tap still shows: Pressable holds it down for a moment.
  const [down, setDown] = React.useState(false);
  const up = down ? 0 : depth;
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      // Never undefined: Android goes on calling a button disabled once it has been.
      disabled={!!disabled}
      className={className}
      style={[{ marginBottom: depth, borderCurve: 'continuous', transform: [{ translateY: depth - up }], boxShadow: `0px ${up}px 0px ${LIP[lip]}` }, style as object]}
      onPressIn={(e: GestureResponderEvent) => {
        setDown(true);
        if (feel === 'click') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
        onPressIn?.(e);
      }}
      onPressOut={(e: GestureResponderEvent) => {
        setDown(false);
        onPressOut?.(e);
      }}
      onPress={(e: GestureResponderEvent) => {
        if (feel === 'tick') Haptics.selectionAsync().catch(() => undefined);
        onPress?.(e);
      }}
    />
  );
}

const TONES = {
  card: { face: 'bg-card', lip: 'card' },
  primary: { face: 'bg-[#143328]', lip: 'primarySoft' },
  gold: { face: 'bg-[#3a2f18]', lip: 'goldSoft' },
  red: { face: 'bg-[#3b1c28]', lip: 'redSoft' },
} as const;
export type PanelTone = keyof typeof TONES;

/** A raised card that only holds things: the same lip, nothing to press. */
export function Panel({ tone = 'card', depth = 4, className, style, ...props }: ViewProps & { className?: string; tone?: PanelTone; depth?: number }) {
  const t = TONES[tone];
  return (
    <View
      className={cn('rounded-3xl p-4', t.face, className)}
      style={[{ marginBottom: depth, borderCurve: 'continuous', boxShadow: `0px ${depth}px 0px ${LIP[t.lip]}` }, style]}
      {...props}
    />
  );
}
