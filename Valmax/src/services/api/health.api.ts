import type { HealthApiResponse } from './api.types';
import { getRequest } from './client';

/** `GET /api/health` — checks that the app can reach the backend. */
export const getHealth = (): Promise<HealthApiResponse> => getRequest<HealthApiResponse>('/health');
