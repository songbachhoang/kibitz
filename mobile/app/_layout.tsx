import '@/global.css';

import { AdsHost } from '@/components/ads-host';
import { Retention } from '@/components/retention';
import { EngineHost } from '@/engine/native-engine';
import { NAV_THEME } from '@/lib/theme';
import { PortalHost } from '@rn-primitives/portal';
import { Stack } from 'expo-router';
import { ThemeProvider } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'nativewind';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export default function RootLayout() {
  const { colorScheme } = useColorScheme();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={NAV_THEME[colorScheme ?? 'light']}>
        <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
        <Stack>
          {/* Declared here so it opens as a sheet: options set inside the screen arrive after the push. */}
          <Stack.Screen name="settings" options={{ title: 'Settings', presentation: 'modal' }} />
        </Stack>
        <EngineHost />
        <Retention />
        <AdsHost />
        <PortalHost />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
