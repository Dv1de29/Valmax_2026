import type { UserApiResponse } from './api.types';
import { getRequest } from './client';

/** `GET /api/users/me` — the signed-in user's profile. */
export const getMe = (): Promise<UserApiResponse> => getRequest<UserApiResponse>('/users/me');
