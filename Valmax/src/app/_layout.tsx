import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';

import { AnimatedSplashOverlay } from '@/components/AnimatedIcon';
import { NotificationBanner } from '@/components/NotificationBanner';
import { BeNibiruProvider } from '@/components/benibiru/BeNibiruProvider';
import { ToastProvider } from '@/components/toast/ToastProvider';
import { useAppBootstrap } from '@/hooks/use-app-bootstrap';
import { useTaskSocket } from '@/hooks/use-task-socket';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useSocialNotifications } from '@/hooks/use-social-notifications';
import { persistor, store, useAppSelector } from '@/store';
import { selectAuthStatus } from '@/store/auth/auth.slice';
import { semanticColors } from '@/theme/colors';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    // Gesture Handler needs one root view above every screen with gestures (e.g. the festival map).
    <GestureHandlerRootView style={styles.root}>
      <Provider store={store}>
        {/* Waits for saved state to load from AsyncStorage; the native splash stays up meanwhile. */}
        <PersistGate loading={null} persistor={persistor}>
          <ThemedApp />
        </PersistGate>
      </Provider>
    </GestureHandlerRootView>
  );
}

/** Applies the active light/dark mode and declares the root stack. */
function ThemedApp() {
  const colorMode = useColorScheme();
  useAppBootstrap();
  const authStatus = useAppSelector(selectAuthStatus);
  const isSignedIn = authStatus === 'signedIn';
  // Live events from the backend while signed in (e.g. staff confirmed my activity → its result screen).
  useTaskSocket(isSignedIn);
  // Friend requests, squad invites, removals: top banner in the app, phone notification in the background.
  useSocialNotifications(isSignedIn);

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
          (auth)/              -> signed out only (Login)
          (tabs)/              -> signed in: screens with the tab bar
          friends/index        -> signed in: friends, requests, suggestions (Profile → My friends), pushed over the tabs
          friends/search       -> signed in: people search, pushed over the tabs
          squad/invite         -> signed in: add friends to my squad, pushed over the tabs
          leaderboard          -> signed in: daily / festival XP rankings (from Profile)
          my-lineup            -> signed in: my saved sets (Home → Festival lineup → My saved)
          users/[userId]       -> signed in: a player's profile page
          settings/            -> signed in: pushed over the tabs with a back button
          settings/developer/  -> dev builds only, signed in or out (opened from Settings or Login), so
                                  dev tools work without a backend; unreachable (even by deep link) in production
          (modals)/            -> signed in: slide-up screens (spin-wheel, prizes)
          tasks/scan           -> signed in: in-app QR scanner for tasks (QR tasks and players' activity QRs)
          tasks/activity/[taskId]            -> signed in: start an activity, show my QR for staff
          tasks/activity/claim/[code]        -> signed in: staff confirm a scanned player QR
          tasks/activity/session/[sessionId] -> signed in: my activity's result (from the socket event)
          tasks/hearing/[taskId]             -> signed in: a hearing check (digits-in-noise test, swipe-back off)
          battles/pop/host/[taskId]  -> signed in: host a pop battle, show my join QR
          battles/pop/join/[code]    -> signed in: what a battle QR opens: join it
          battles/pop/[battleId]     -> signed in: the battle (gestures off, so a swipe can't leave mid-battle)
          tasks/qr/[token]     -> signed in or out: what a task QR opens (signed out it asks to log in
                                  first, so a scanned link isn't lost)
          When the auth status flips, the guards swap groups and Expo Router navigates by itself.
          Nothing renders while the saved session is being checked (the splash covers it). */}
      <ToastProvider>
        <BeNibiruProvider enabled={isSignedIn}>
          {authStatus !== 'unknown' && (
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Protected guard={!isSignedIn}>
                <Stack.Screen name="(auth)" />
              </Stack.Protected>
              <Stack.Protected guard={isSignedIn}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="friends/index" />
                <Stack.Screen name="friends/search" />
                <Stack.Screen name="squad/invite" />
                <Stack.Screen name="leaderboard" />
                <Stack.Screen name="my-lineup" />
                <Stack.Screen name="users/[userId]" />
                <Stack.Screen name="archetypes" />
                <Stack.Screen name="settings/index" />
                <Stack.Screen name="(modals)" options={{ presentation: 'modal' }} />
                <Stack.Screen name="tasks/scan" options={{ presentation: 'fullScreenModal' }} />
                <Stack.Screen name="tasks/activity/[taskId]" />
                <Stack.Screen name="tasks/activity/claim/[code]" />
                <Stack.Screen name="tasks/activity/session/[sessionId]" />
                <Stack.Screen name="tasks/hearing/[taskId]" options={{ gestureEnabled: false }} />
                <Stack.Screen name="battles/pop/index" />
                <Stack.Screen name="battles/pop/host/[taskId]" />
                <Stack.Screen name="battles/pop/join/[code]" />
                <Stack.Screen name="battles/pop/[battleId]" options={{ gestureEnabled: false }} />
                <Stack.Screen name="benibiru/capture" options={{ presentation: 'fullScreenModal' }} />
                <Stack.Screen name="benibiru/instant/[id]" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
              </Stack.Protected>
              <Stack.Screen name="tasks/qr/[token]" />
              <Stack.Protected guard={__DEV__}>
                <Stack.Screen name="settings/developer/index" />
                <Stack.Screen name="settings/developer/colors" />
                <Stack.Screen name="settings/developer/map" />
                <Stack.Screen name="settings/developer/task-codes" />
                <Stack.Screen name="settings/developer/activities" />
                <Stack.Screen name="settings/developer/hearing" options={{ gestureEnabled: false }} />
              </Stack.Protected>
            </Stack>
          )}
          {isSignedIn && <NotificationBanner />}
        </BeNibiruProvider>
      </ToastProvider>
      {/* Last, so the launch animation plays on top of everything. */}
      <AnimatedSplashOverlay />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
