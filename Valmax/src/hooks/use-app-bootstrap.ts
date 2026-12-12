import { useEffect } from 'react';

import { setSessionExpiredListener } from '@/services/api/client';
import { useAppDispatch } from '@/store';
import { restoreSession, sessionExpired } from '@/store/auth/auth.thunks';

/**
 * Startup work, run once from the root layout:
 * 1. When the API client can't refresh the session, sign out (shows Login).
 * 2. Restore the saved session; auth status leaves `unknown` when done.
 */
export function useAppBootstrap(): void {
  const dispatch = useAppDispatch();

  useEffect(() => {
    setSessionExpiredListener(() => dispatch(sessionExpired()));
    dispatch(restoreSession());
    return () => setSessionExpiredListener(null);
  }, [dispatch]);
}
