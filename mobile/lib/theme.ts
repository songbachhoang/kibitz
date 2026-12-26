import type { Tone } from '@lib/today';
import { DarkTheme, type Theme } from 'expo-router/react-navigation';
import { Platform } from 'react-native';

// Matewise night board: the same palette as global.css, for places that need plain colour values
// (navigation bars, the board, SVG). The app is dark-only.
const NIGHT = {
  background: '#0e1320',
  foreground: '#f4f6fa',
  card: '#171f31',
  cardForeground: '#f4f6fa',
  primary: '#2ed17a',
  primaryLip: '#198f50',
  secondary: '#232c43',
  muted: '#232c43',
  mutedForeground: '#97a2ba',
  destructive: '#f8595e',
  border: '#2b3550',
  gold: '#ffc83d',
  info: '#5c8dff',
};

export const THEME = { light: NIGHT, dark: NIGHT };

/** The colours of tasks and goals, by tone. */
export const TONE: Record<Tone, string> = {
  green: NIGHT.primary,
  gold: NIGHT.gold,
  orange: '#ff8a3d',
  teal: '#2dd4bf',
  violet: '#8b5cf6',
  tan: '#c9a66b',
  blue: '#5b8cff',
};

/** SF Pro Rounded on iOS; Android keeps its system font. */
export const ROUNDED = Platform.OS === 'ios' ? 'ui-rounded' : undefined;

/** Board squares: night blue, matching the palette. */
export const BOARD_COLORS = { white: '#c9d4ea', black: '#5d74a3', lastMoveHighlight: 'rgba(255, 200, 61, 0.5)', checkmateHighlight: '#ff4d57' };

const nav: Theme = {
  ...DarkTheme,
  colors: {
    background: NIGHT.background,
    border: NIGHT.border,
    card: NIGHT.background,
    notification: NIGHT.destructive,
    primary: NIGHT.primary,
    text: NIGHT.foreground,
  },
};

export const NAV_THEME: Record<'light' | 'dark', Theme> = { light: nav, dark: nav };
