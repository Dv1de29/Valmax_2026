import { router } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { showInAppNotification } from '@/services/notifications/in-app-notifications';
import {
  onPhoneNotificationTap,
  requestNotificationPermission,
  showPhoneNotification,
} from '@/services/notifications/phone-notifications';
import { onSocketEvent } from '@/services/realtime/task-socket';
import { socialNotificationFor } from '@/utils/social-notification';

/**
 * Tells the player about friend and squad events from the socket (root layout, while signed in): a friend
 * request, a squad invite, being removed by a friend, kicked from the squad, or the squad deleted.
 * In the app it's the top banner; in the background, a phone notification. Tapping either opens the place
 * to act on it (Friends or Profile).
 */
export function useSocialNotifications(isSignedIn: boolean): void {
  useEffect(() => {
    if (!isSignedIn) return;
    void requestNotificationPermission();
    const unsubscribeEvents = onSocketEvent((event) => {
      const notification = socialNotificationFor(event);
      if (!notification) return;
      if (AppState.currentState === 'active') {
        showInAppNotification(notification);
      } else {
        void showPhoneNotification(notification);
      }
    });
    const unsubscribeTaps = onPhoneNotificationTap((href) => router.push(href));
    return () => {
      unsubscribeEvents();
      unsubscribeTaps();
    };
  }, [isSignedIn]);
}
