import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';

import { apiErrorMessage } from '@/services/api/api-error';
import type { WonPrizeApiResponse } from '@/services/api/api.types';
import { getMyPrize } from '@/services/api/prizes.api';

/** How often an active voucher re-checks its status, so it flips to "Used" right after the stand scans it. */
const POLL_MS = 4000;

/** One prize's voucher. While it's active, polls the backend until a stand redeems it. */
export function useVoucher(prizeId: string) {
  const [prize, setPrize] = useState<WonPrizeApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const previousStatus = useRef<WonPrizeApiResponse['status'] | null>(null);

  const load = useCallback(async () => {
    try {
      const latest = await getMyPrize(prizeId);
      if (previousStatus.current === 'ACTIVE' && latest.status === 'USED') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      previousStatus.current = latest.status;
      setPrize(latest);
      setError(null);
    } catch (e) {
      setError(apiErrorMessage(e, "Couldn't load this voucher."));
    }
  }, [prizeId]);

  useEffect(() => {
    void load();
  }, [load]);

  const isActive = prize?.status === 'ACTIVE';
  useEffect(() => {
    if (!isActive) return;
    const timer = setInterval(() => void load(), POLL_MS);
    return () => clearInterval(timer);
  }, [isActive, load]);

  return { prize, error, reload: load };
}
