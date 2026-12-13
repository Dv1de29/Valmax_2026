import { useCallback, useEffect, useState } from 'react';

import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { apiErrorMessage } from '@/services/api/api-error';
import type { LeaderboardApiResponse, LeaderboardPeriodApi } from '@/services/api/api.types';
import { getLeaderboard } from '@/services/api/leaderboard.api';

type BoardState =
  | { status: 'loading' }
  | { status: 'ready'; board: LeaderboardApiResponse }
  | { status: 'error'; message: string };

/**
 * The leaderboard of `period`, fetched only when it's shown: when the screen opens or comes back into view,
 * and when the player switches to that tab. The last result per tab stays on screen while it refreshes.
 */
export function useLeaderboard(period: LeaderboardPeriodApi) {
  const [boards, setBoards] = useState<Partial<Record<LeaderboardPeriodApi, BoardState>>>({});

  const load = useCallback(async () => {
    try {
      const board = await getLeaderboard(period);
      setBoards((current) => ({ ...current, [period]: { status: 'ready', board } }));
    } catch (cause) {
      setBoards((current) =>
        // Keep a board we already have; only show the error when there's nothing else to show.
        current[period]?.status === 'ready'
          ? current
          : { ...current, [period]: { status: 'error', message: apiErrorMessage(cause, "Couldn't load the leaderboard.") } },
      );
    }
  }, [period]);

  // On open and on every switch of tab (a new `load`); returning to the screen refreshes too.
  useEffect(() => {
    void load();
  }, [load]);
  useLoadOnFocus(load, { onMount: false });

  return { state: boards[period] ?? ({ status: 'loading' } as const), reload: load };
}
