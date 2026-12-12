import type { PageApiResponse } from '@/services/api/api.types';

/**
 * Wraps a plain (non-paged) list as one page, so `UserListSection` can show it
 * (no "Show more"). E.g. `fetchPage={async () => asSinglePage(await getSuggestedFriends())}`.
 */
export function asSinglePage<T>(items: T[]): PageApiResponse<T> {
  return { items, page: 0, size: items.length, totalItems: items.length, hasMore: false };
}
