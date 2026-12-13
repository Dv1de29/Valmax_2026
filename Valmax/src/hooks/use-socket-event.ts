import { useEffect, useRef } from 'react';

import type { SocketEventApi } from '@/services/api/api.types';
import { onSocketEvent } from '@/services/realtime/task-socket';

type SocketEventType = SocketEventApi['type'];

/**
 * Calls `handler` whenever the socket delivers one of `types` while the component is mounted, e.g. to
 * reload a list another user just changed. The latest `handler` is always used, so it needn't be memoized.
 */
export function useSocketEvent(types: readonly SocketEventType[], handler: (event: SocketEventApi) => void): void {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;
  const key = types.join(',');

  useEffect(() => {
    const wanted = new Set(key.split(','));
    return onSocketEvent((event) => {
      if (wanted.has(event.type)) handlerRef.current(event);
    });
  }, [key]);
}
