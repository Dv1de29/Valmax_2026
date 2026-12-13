import type { Href } from 'expo-router';

/** A short message for the player: shown as the in-app banner, or a phone notification in the background. */
export interface AppNotification {
  title: string;
  body: string;
  /** Where tapping it goes. */
  href?: Href;
}

type Listener = (notification: AppNotification) => void;

const listeners = new Set<Listener>();

/** Shows `notification` in the banner at the top of the app (`NotificationBanner`, root layout). */
export function showInAppNotification(notification: AppNotification): void {
  listeners.forEach((listener) => listener(notification));
}

/** Used by `NotificationBanner`; returns the unsubscribe function. */
export function onInAppNotification(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
