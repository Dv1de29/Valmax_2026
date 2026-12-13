import { useCallback, useEffect, useState } from 'react';

import { apiErrorMessage } from '@/services/api/api-error';
import type { HearingCheckApiResponse, HearingPhaseApi, HearingResultApiRequest } from '@/services/api/api.types';
import { devResetHearingCheck, getHearingCheck, submitHearingResult } from '@/services/api/hearing.api';

import { HEARING } from './hearing-strings';

type CheckState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; check: HearingCheckApiResponse };

/**
 * The hearing check and my current cycle from the backend. `timeLimits: false` (Developer menu) uses the
 * dev endpoints, which skip the daily windows and the cooldown.
 */
export function useHearingCheck(taskId: string, timeLimits: boolean) {
  const [state, setState] = useState<CheckState>({ status: 'loading' });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      setState({ status: 'ready', check: await getHearingCheck(taskId, timeLimits) });
    } catch (error) {
      setState({ status: 'error', message: apiErrorMessage(error, HEARING.loadFailed) });
    }
  }, [taskId, timeLimits]);

  useEffect(() => {
    void load();
  }, [load]);

  /** Saves a finished test; rejects with `ApiError` (the caller shows it and can retry). */
  const submit = useCallback(
    async (phase: HearingPhaseApi, result: HearingResultApiRequest) => {
      const check = await submitHearingResult(taskId, phase, result, timeLimits);
      setState({ status: 'ready', check });
      return check;
    },
    [taskId, timeLimits],
  );

  /** Dev only: forget today's tests. */
  const reset = useCallback(async () => {
    setState({ status: 'ready', check: await devResetHearingCheck(taskId) });
  }, [taskId]);

  return { state, reload: load, submit, reset };
}
