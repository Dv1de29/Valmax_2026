import type { PageApiResponse, WheelApiResponse, WheelSpinApiResponse, WonPrizeApiResponse } from './api.types';
import { getRequest, postRequest } from './client';

/** `GET /api/wheel` — the prize wheel's slices, clockwise from the top, and whether I can spin today. */
export const getWheel = (): Promise<WheelApiResponse> => getRequest<WheelApiResponse>('/wheel');

/**
 * `POST /api/wheel/spin` — spins the wheel; the server picks the prize and saves it with a voucher code.
 * Once per day: a second spin rejects with 409 `already_spun_today`.
 */
export const spinWheel = (): Promise<WheelSpinApiResponse> => postRequest<WheelSpinApiResponse>('/wheel/spin');

/** `GET /api/wheel/prizes?page=&size=` — my prizes and vouchers, newest first (size 1-50). */
export const getMyPrizes = (page = 0, size = 20): Promise<PageApiResponse<WonPrizeApiResponse>> =>
  getRequest<PageApiResponse<WonPrizeApiResponse>>('/wheel/prizes', { params: { page, size } });

/** `GET /api/wheel/prizes/{id}` — one of my prizes (404 if it isn't mine). */
export const getMyPrize = (id: string): Promise<WonPrizeApiResponse> =>
  getRequest<WonPrizeApiResponse>(`/wheel/prizes/${id}`);
