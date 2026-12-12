import { api } from '@/api/client';

/** Mirrors `GET /api/health` in backend `HealthController`. */
export type HealthResponse = {
  status: string;
};

export function getHealth(): Promise<HealthResponse> {
  return api.get<HealthResponse>('/api/health');
}
