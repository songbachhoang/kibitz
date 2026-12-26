import '@/global.css';

import { Retention } from '@/components/retention';
import { EngineHost } from '@/engine/native-engine';
import { NAV_THEME, ROUNDED, THEME } from '@/lib/theme';
import { PortalHost } from '@rn-primitives/portal';
import { Stack } from 'expo-router';
import { ThemeProvider } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { colorScheme } from 'nativewind';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

// A link opens its screen on top of Home, so there's a way back.
export const unstable_settings = { anchor: '(tabs)' };

// The app is dark-only: the night-board palette in global.css.
colorScheme.set('dark');

const night = THEME.dark;

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: night.background }}>
      <ThemeProvider value={NAV_THEME.dark}>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: night.background },
            headerShadowVisible: false,
            headerTintColor: night.foreground,
            headerTitleStyle: { fontFamily: ROUNDED, fontWeight: '800' },
            headerLargeTitleStyle: { fontFamily: ROUNDED, fontWeight: '900' },
            headerBackButtonDisplayMode: 'minimal',
            contentStyle: { backgroundColor: night.background },
          }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Home' }} />
          {/* Declared here so it opens as a sheet: options set inside the screen arrive after the push. */}
          <Stack.Screen name="settings" options={{ title: 'Settings', presentation: 'modal' }} />
          {/* Swiped through sideways, so a sideways swipe doesn't leave it. */}
          <Stack.Screen name="month/[month]/index" options={{ headerShown: false, animation: 'slide_from_bottom', gestureEnabled: false }} />
        </Stack>
        <EngineHost />
        <Retention />
        <PortalHost />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
