import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { ROUTES } from '@/navigation/routes';
import { ApiError, apiErrorMessage } from '@/services/api/api-error';
import type { ActivityClaimApiResponse } from '@/services/api/api.types';
import { getActivitySession, startActivity } from '@/services/api/tasks.api';
import { onSocketReady } from '@/services/realtime/task-socket';

export type ActivityClaimState =
  | { status: 'loading' }
  | { status: 'ready'; claim: ActivityClaimApiResponse }
  | { status: 'error'; code: string | undefined; message: string };

/**
 * Starts the activity (once per task) and keeps its QR. `restart()` gets a fresh code after it expires.
 *
 * Completion normally arrives as a `TASK_COMPLETED` socket event (handled app-wide by `useTaskSocket`).
 * As a fallback for a missed event, this re-checks the session when the socket reconnects and when the
 * app returns to the foreground, and opens the result screen if staff already confirmed it.
 */
export function useActivityClaim(taskId: string) {
  const [state, setState] = useState<ActivityClaimState>({ status: 'loading' });
  const startedFor = useRef<string | null>(null);
  const sessionId = state.status === 'ready' ? state.claim.sessionId : null;

  const restart = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      setState({ status: 'ready', claim: await startActivity(taskId) });
    } catch (cause) {
      setState({
        status: 'error',
        code: cause instanceof ApiError ? cause.code : undefined,
        message: apiErrorMessage(cause, "Couldn't start this activity. Please try again."),
      });
    }
  }, [taskId]);

  useEffect(() => {
    if (startedFor.current === taskId) return;
    startedFor.current = taskId;
    void restart();
  }, [taskId, restart]);

  useEffect(() => {
    if (!sessionId) return;
    const checkCompleted = async () => {
      try {
        const session = await getActivitySession(sessionId);
        if (session.status === 'COMPLETED') router.replace(ROUTES.activityResult(sessionId));
      } catch {
        // Still offline; the next reconnect checks again.
      }
    };
    const unsubscribe = onSocketReady(() => void checkCompleted());
    const appState = AppState.addEventListener('change', (next) => {
      if (next === 'active') void checkCompleted();
    });
    return () => {
      unsubscribe();
      appState.remove();
    };
  }, [sessionId]);

  return { state, restart };
}
