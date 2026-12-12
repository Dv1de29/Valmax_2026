import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { apiErrorMessage } from '@/services/api/api-error';
import type { WonPrizeApiResponse } from '@/services/api/api.types';
import { getMyPrizes } from '@/services/api/prizes.api';

const PAGE_SIZE = 20;

/**
 * My won prizes, newest first, loaded a page at a time. Reloads whenever the screen comes back
 * into focus (e.g. after a voucher was used), quietly once it has data.
 */
export function usePrizes() {
  const [prizes, setPrizes] = useState<WonPrizeApiResponse[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasLoaded = useRef(false);

  const reload = useCallback(async () => {
    if (!hasLoaded.current) setIsLoading(true);
    setError(null);
    try {
      const first = await getMyPrizes(0, PAGE_SIZE);
      setPrizes(first.items);
      setPage(0);
      setHasMore(first.hasMore);
      hasLoaded.current = true;
    } catch (e) {
      setError(apiErrorMessage(e, "Couldn't load your prizes."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const loadMore = useCallback(async () => {
    setIsLoadingMore(true);
    try {
      const next = await getMyPrizes(page + 1, PAGE_SIZE);
      setPrizes((current) => [...current, ...next.items]);
      setPage(next.page);
      setHasMore(next.hasMore);
    } catch (e) {
      setError(apiErrorMessage(e, "Couldn't load more prizes."));
    } finally {
      setIsLoadingMore(false);
    }
  }, [page]);

  return { prizes, hasMore, isLoading, isLoadingMore, error, reload, loadMore };
}
