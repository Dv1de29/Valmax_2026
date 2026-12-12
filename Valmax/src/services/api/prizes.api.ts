import type { PageApiResponse, WonPrizeApiResponse } from './api.types';
import { getRequest } from './client';

/** `GET /api/prizes?page=&size=` — my prizes and vouchers (from the wheel or the shop), newest first (size 1-50). */
export const getMyPrizes = (page = 0, size = 20): Promise<PageApiResponse<WonPrizeApiResponse>> =>
  getRequest<PageApiResponse<WonPrizeApiResponse>>('/prizes', { params: { page, size } });

/** `GET /api/prizes/{id}` — one of my prizes (404 if it isn't mine). */
export const getMyPrize = (id: string): Promise<WonPrizeApiResponse> =>
  getRequest<WonPrizeApiResponse>(`/prizes/${id}`);
