import type { FriendInstant } from '@/store/benibiru/benibiru.types';

export function orderInstants(friends: FriendInstant[], viewedIds: string[]): FriendInstant[] {
  return [...friends].sort((a, b) => Number(viewedIds.includes(a.id)) - Number(viewedIds.includes(b.id)) || b.takenAt - a.takenAt);
}

export function unopenedQueue(friends: FriendInstant[], viewedIds: string[], startId: string): FriendInstant[] {
  const unopened = orderInstants(friends, viewedIds).filter((instant) => !viewedIds.includes(instant.id));
  const start = unopened.findIndex((instant) => instant.id === startId);
  return start < 0 ? [] : [...unopened.slice(start), ...unopened.slice(0, start)];
}
