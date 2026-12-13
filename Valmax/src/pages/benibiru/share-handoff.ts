import { AppState, type AppStateStatus } from 'react-native';

import { BENIBIRU } from '@/constants/benibiru';

export function shareWithHandoff(open: () => Promise<unknown>, signal: AbortSignal): Promise<boolean> {
  return new Promise((resolve) => {
    let leftAt: number | null = null;
    let awayMs = 0;
    let opened = false;
    let settled = false;
    let grace: ReturnType<typeof setTimeout> | null = null;

    const clearGrace = () => {
      if (grace !== null) clearTimeout(grace);
      grace = null;
    };

    const finish = (shared: boolean) => {
      if (settled) return;
      settled = true;
      clearGrace();
      subscription.remove();
      signal.removeEventListener('abort', onAbort);
      resolve(shared);
    };

    const decide = () => {
      if (!opened || leftAt !== null) return;
      if (awayMs >= BENIBIRU.shareMinAwayMs) {
        finish(true);
        return;
      }
      clearGrace();
      grace = setTimeout(() => finish(false), BENIBIRU.shareHandoffWaitMs);
    };

    const onChange = (state: AppStateStatus) => {
      if (state === 'active') {
        if (leftAt !== null) awayMs += Date.now() - leftAt;
        leftAt = null;
        decide();
        return;
      }
      clearGrace();
      leftAt ??= Date.now();
    };

    const onAbort = () => finish(false);

    const subscription = AppState.addEventListener('change', onChange);
    signal.addEventListener('abort', onAbort);
    if (signal.aborted) {
      finish(false);
      return;
    }

    open().then(
      () => {
        opened = true;
        decide();
      },
      () => finish(false),
    );
  });
}
