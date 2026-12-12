import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useMemo } from 'react';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';

import { AnimatedSplashOverlay } from '@/components/AnimatedIcon';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { persistor, store } from '@/store';
import { semanticColors } from '@/theme/colors';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <Provider store={store}>
      {/* Waits for saved state to load from AsyncStorage; the native splash stays up meanwhile. */}
      <PersistGate loading={null} persistor={persistor}>
        <ThemedApp />
      </PersistGate>
    </Provider>
  );
}

/** Applies the active light/dark mode and declares the root stack. */
function ThemedApp() {
  const colorMode = useColorScheme();

  // Paint navigation backgrounds from our tokens, else react-navigation's
  // default white/black shows through behind screens.
  const navigationTheme = useMemo(() => {
    const base = colorMode === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: { ...base.colors, background: semanticColors[colorMode].surface.background },
    };
  }, [colorMode]);

  return (
    <ThemeProvider value={navigationTheme}>
      {/* Inverted: light glyphs on a dark app, dark glyphs on a light one. */}
      <StatusBar style={colorMode === 'dark' ? 'light' : 'dark'} />
      {/* Root stack. Headers are drawn by each page with <ScreenHeader>.
          (tabs)/              -> screens with the tab bar
          settings/            -> pushed over the tabs with a back button
          settings/developer/  -> dev builds only; unreachable (even by deep link) in production
          Add a (modals)/ group with presentation: 'modal' for slide-up screens,
          and wrap groups in <Stack.Protected guard={...}> once there is auth. */}
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="settings/index" />
        <Stack.Protected guard={__DEV__}>
          <Stack.Screen name="settings/developer/index" />
          <Stack.Screen name="settings/developer/colors" />
        </Stack.Protected>
      </Stack>
      {/* Last, so the launch animation plays on top of everything. */}
      <AnimatedSplashOverlay />
    </ThemeProvider>
  );
}
