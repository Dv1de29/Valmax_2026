import type { Href } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { AppNotification } from './in-app-notifications';

/**
 * Phone notifications posted by the app itself while it runs in the background (local notifications:
 * no push server, works in Expo Go). They only appear while the OS keeps the app and its socket alive,
 * usually a few minutes on Android and less on iOS; a closed app gets nothing.
 */

const isSupported = Platform.OS !== 'web';

// Only posted in the background, but if one fires while the app is open, show it like normal.
if (isSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/** Asks once for permission to post notifications (later calls return the saved answer). */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!isSupported) return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Posts `notification` now. Silently skipped without permission. */
export async function showPhoneNotification({ title, body, href }: AppNotification): Promise<void> {
  if (!isSupported) return;
  try {
    await Notifications.scheduleNotificationAsync({ content: { title, body, data: href ? { href } : {} }, trigger: null });
  } catch {
    // No permission or not available: the in-app lists still show it next time.
  }
}

/** Calls `listener` with the notification's `href` when the player taps one; returns the unsubscribe function. */
export function onPhoneNotificationTap(listener: (href: Href) => void): () => void {
  if (!isSupported) return () => undefined;
  const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
    const href = response.notification.request.content.data?.href;
    if (typeof href === 'string') listener(href as Href);
  });
  return () => subscription.remove();
}
