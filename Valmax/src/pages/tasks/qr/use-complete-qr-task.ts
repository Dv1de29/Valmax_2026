import { useCallback, useEffect, useRef, useState } from 'react';

import { ApiError, apiErrorMessage } from '@/services/api/api-error';
import type { QrTaskCompletionApiResponse } from '@/services/api/api.types';
import { completeQrTask } from '@/services/api/tasks.api';

export type CompleteQrTaskState =
  | { status: 'idle' | 'loading' }
  | { status: 'success'; result: QrTaskCompletionApiResponse }
  /** `code` is the backend's error code (`already_completed`, `qr_task_not_found`, …), if any. */
  | { status: 'error'; code: string | undefined; message: string };

/**
 * Completes the QR task for `token` once `enabled` (signed in). Runs once per token, so remounts or a
 * second render can't send it twice (the server would answer `already_completed`). `retry` sends it again.
 */
export function useCompleteQrTask(token: string, enabled: boolean) {
  const [state, setState] = useState<CompleteQrTaskState>({ status: 'idle' });
  const sentFor = useRef<string | null>(null);

  const send = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      setState({ status: 'success', result: await completeQrTask(token) });
    } catch (cause) {
      setState({
        status: 'error',
        code: cause instanceof ApiError ? cause.code : undefined,
        message: apiErrorMessage(cause, "Couldn't complete this task. Please try again."),
      });
    }
  }, [token]);

  useEffect(() => {
    if (!enabled || sentFor.current === token) return;
    sentFor.current = token;
    void send();
  }, [enabled, token, send]);

  return { state, retry: send };
}
