import type { LeaderboardApiResponse, LeaderboardPeriodApi } from './api.types';
import { getRequest } from './client';

/** `GET /api/leaderboard?period=` — the top 50 of today (`DAILY`) or the whole festival (`FESTIVAL`), and my rank. */
export const getLeaderboard = (period: LeaderboardPeriodApi): Promise<LeaderboardApiResponse> =>
  getRequest<LeaderboardApiResponse>('/leaderboard', { params: { period } });
