import * as Notifications from 'expo-notifications';
import { AppState, Platform } from 'react-native';

import { BENIBIRU_COPY } from '@/constants/benibiru';
import { semanticColors } from '@/theme/colors';

const CHANNEL_ID = 'benibiru-alerts';
const NOTIFICATION_ID = 'benibiru-cycle';
const OPEN_ACTION = 'open-benibiru';
const MIN_LEAD_MS = 1_000;

export const notificationsSupported = true;

export interface BeNibiruNotificationHandlers {
  onReceived: () => void;
  onOpened: () => void;
}

function isBeNibiru(notification: Notifications.Notification): boolean {
  return notification.request.content.data?.action === OPEN_ACTION;
}

export function configureBeNibiruNotifications(): void {
  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      const handledInApp = isBeNibiru(notification) && AppState.currentState === 'active';
      return {
        shouldShowBanner: !handledInApp,
        shouldShowList: !handledInApp,
        shouldPlaySound: !handledInApp,
        shouldSetBadge: false,
      };
    },
  });
}

export async function prepareBeNibiruNotifications(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'BeNibiru',
        importance: Notifications.AndroidImportance.MAX,
        enableVibrate: true,
        vibrationPattern: [0, 250, 150, 250],
        sound: 'default',
        lightColor: semanticColors.dark.festival.cyan,
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      });
    }
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    return (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

export async function cancelBeNibiruNotification(): Promise<void> {
  await Promise.allSettled([
    Notifications.cancelScheduledNotificationAsync(NOTIFICATION_ID),
    Notifications.dismissNotificationAsync(NOTIFICATION_ID),
  ]);
}

export async function scheduleBeNibiruNotification(at: number): Promise<void> {
  await cancelBeNibiruNotification();
  if (at - Date.now() < MIN_LEAD_MS) return;
  try {
    await Notifications.scheduleNotificationAsync({
      identifier: NOTIFICATION_ID,
      content: {
        title: BENIBIRU_COPY.title,
        body: BENIBIRU_COPY.body,
        data: { action: OPEN_ACTION },
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.MAX,
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL_ID },
    });
  } catch {
    return;
  }
}

export function subscribeBeNibiruNotifications({ onReceived, onOpened }: BeNibiruNotificationHandlers): () => void {
  const received = Notifications.addNotificationReceivedListener((notification) => {
    if (isBeNibiru(notification)) onReceived();
  });
  const opened = Notifications.addNotificationResponseReceivedListener((response) => {
    if (!isBeNibiru(response.notification)) return;
    Notifications.clearLastNotificationResponse();
    onOpened();
  });
  return () => {
    received.remove();
    opened.remove();
  };
}

export function takeLaunchNotification(): boolean {
  const response = Notifications.getLastNotificationResponse();
  if (!response || !isBeNibiru(response.notification)) return false;
  Notifications.clearLastNotificationResponse();
  return true;
}
