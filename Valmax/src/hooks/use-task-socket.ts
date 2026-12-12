import { router } from 'expo-router';
import { useEffect } from 'react';

import { ROUTES } from '@/navigation/routes';
import { onSocketEvent, startTaskSocket, stopTaskSocket } from '@/services/realtime/task-socket';

/**
 * Keeps the app's socket open while signed in (root layout), and reacts to its events wherever the
 * player is in the app: `TASK_COMPLETED` (staff confirmed my activity) opens its result screen.
 */
export function useTaskSocket(isSignedIn: boolean): void {
  useEffect(() => {
    if (!isSignedIn) return;
    startTaskSocket();
    const unsubscribe = onSocketEvent((event) => {
      if (event.type === 'TASK_COMPLETED') {
        router.push(ROUTES.activityResult(event.result.sessionId));
      }
    });
    return () => {
      unsubscribe();
      stopTaskSocket();
    };
  }, [isSignedIn]);
}
