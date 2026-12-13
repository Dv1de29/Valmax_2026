export const notificationsSupported = false;

export interface BeNibiruNotificationHandlers {
  onReceived: () => void;
  onOpened: () => void;
}

export function configureBeNibiruNotifications(): void {}

export async function prepareBeNibiruNotifications(): Promise<boolean> {
  return false;
}

export async function cancelBeNibiruNotification(): Promise<void> {}

export async function scheduleBeNibiruNotification(_at: number): Promise<void> {}

export function subscribeBeNibiruNotifications(_handlers: BeNibiruNotificationHandlers): () => void {
  return () => undefined;
}

export function takeLaunchNotification(): boolean {
  return false;
}
