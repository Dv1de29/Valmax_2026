import { usePathname, useRootNavigationState, useRouter } from 'expo-router';
import { type ReactNode, useCallback, useEffect, useMemo, useRef } from 'react';

import { useToast } from '@/components/toast/ToastProvider';
import { WindowOverlay } from '@/components/WindowOverlay';
import { ROUTES } from '@/navigation/routes';
import {
  notificationsSupported,
  subscribeBeNibiruNotifications,
  takeLaunchNotification,
} from '@/services/notifications/benibiru-notifications';

import { BeNibiruBanner } from './BeNibiruBanner';
import { BeNibiruContext, type BeNibiruContextValue } from './benibiru-context';
import { useBeNibiruCycle } from './use-benibiru-cycle';

const OPEN_DEBOUNCE_MS = 1_500;
const BENIBIRU_PATH = '/benibiru';

export function BeNibiruProvider({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();
  const navigationKey = useRootNavigationState()?.key;
  const navigationReady = enabled && Boolean(navigationKey);
  const { liveDeadline, bannerVisible, refresh, triggerNow, notifyIn: scheduleIn, resetDemo, dismissLive, publish } = useBeNibiruCycle(enabled);
  const lastOpenedAt = useRef(0);

  const openCapture = useCallback(() => {
    const now = Date.now();
    if (now - lastOpenedAt.current < OPEN_DEBOUNCE_MS) return;
    lastOpenedAt.current = now;
    dismissLive();
    router.push(ROUTES.beNibiruCapture);
  }, [dismissLive, router]);

  useEffect(() => {
    if (!navigationReady) return;
    if (takeLaunchNotification()) openCapture();
    return subscribeBeNibiruNotifications({ onReceived: refresh, onOpened: openCapture });
  }, [navigationReady, openCapture, refresh]);

  const notifyIn = useCallback(
    (ms: number) => {
      scheduleIn(ms);
      const seconds = Math.round(ms / 1000);
      toast(
        notificationsSupported
          ? { title: `Ieși din aplicație — notificarea apare în ${seconds}s`, tone: 'info' }
          : { title: `Banner-ul apare în ${seconds}s`, message: 'Pe web nu există notificări de sistem.', tone: 'info' },
      );
    },
    [scheduleIn, toast],
  );

  const value = useMemo<BeNibiruContextValue>(
    () => ({ enabled, liveDeadline, openCapture, dismissLive, triggerNow, notifyIn, resetDemo, publish }),
    [enabled, liveDeadline, openCapture, dismissLive, triggerNow, notifyIn, resetDemo, publish],
  );

  const showBanner = bannerVisible && liveDeadline !== null && !pathname.startsWith(BENIBIRU_PATH);

  return (
    <BeNibiruContext.Provider value={value}>
      {children}
      {showBanner && liveDeadline !== null ? (
        <WindowOverlay>
          <BeNibiruBanner deadline={liveDeadline} onCapture={openCapture} onLater={dismissLive} />
        </WindowOverlay>
      ) : null}
    </BeNibiruContext.Provider>
  );
}
