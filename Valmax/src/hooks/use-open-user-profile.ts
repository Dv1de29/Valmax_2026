import { useRouter } from 'expo-router';
import { useCallback } from 'react';

import { ROUTES } from '@/navigation/routes';
import type { UserSummaryApiResponse } from '@/services/api/api.types';

/** Opens a player's profile page; pass it to a row's `onPress` (`UserRow`, `UserListSection.onPressUser`, …). */
export function useOpenUserProfile(): (user: Pick<UserSummaryApiResponse, 'id'>) => void {
  const router = useRouter();
  return useCallback((user) => router.push(ROUTES.userProfile(user.id)), [router]);
}
