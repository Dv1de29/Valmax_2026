import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useState } from 'react';

import { ApiError, apiErrorMessage } from '@/services/api/api-error';
import type { WheelSegmentApiResponse, WheelSpinApiResponse } from '@/services/api/api.types';
import { getWheel, spinWheel } from '@/services/api/wheel.api';

/**
 * - `loading` / `loadError`: fetching the slices
 * - `ready`: waiting for a spin (check `canSpin`: one per day)
 * - `spinning`: waiting for the server, then for the wheel to stop
 * - `won`: stopped on `result.prize`
 */
export type SpinWheelStatus = 'loading' | 'loadError' | 'ready' | 'spinning' | 'won';

/** Loads the wheel from the backend and runs the day's spin (the server picks the prize). */
export function useSpinWheel() {
  const [segments, setSegments] = useState<WheelSegmentApiResponse[]>([]);
  const [canSpin, setCanSpin] = useState(false);
  const [nextSpinAt, setNextSpinAt] = useState<string | null>(null);
  const [status, setStatus] = useState<SpinWheelStatus>('loading');
  const [result, setResult] = useState<WheelSpinApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const wheel = await getWheel();
      setSegments(wheel.segments);
      setCanSpin(wheel.canSpin);
      setNextSpinAt(wheel.nextSpinAt);
      setStatus('ready');
    } catch (e) {
      setError(apiErrorMessage(e, "Couldn't load the wheel."));
      setStatus('loadError');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const spin = useCallback(async () => {
    setStatus('spinning');
    setError(null);
    try {
      const spun = await spinWheel();
      setCanSpin(false);
      setNextSpinAt(spun.nextSpinAt);
      // A new result object makes <PrizeWheel> turn to it, then call onSpinEnd.
      setResult(spun);
    } catch (e) {
      // Spun on another device meanwhile: lock the button until tomorrow.
      if (e instanceof ApiError && e.code === 'already_spun_today') setCanSpin(false);
      setError(apiErrorMessage(e, "Couldn't spin the wheel. Try again."));
      setStatus('ready');
    }
  }, []);

  const onSpinEnd = useCallback(() => {
    setStatus('won');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  return { segments, canSpin, nextSpinAt, status, result, error, reload: load, spin, onSpinEnd };
}
