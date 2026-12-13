import type { ConciergeRequest, ConciergeResponse, RemoteReviewSummary, RestaurantSummaryRequest, ValmaxMapAi } from '@/modules/valmax-map';
import { devServerOrigin, localOrigin } from '@/services/api/config';

const AI_PORT = 3000;
const AI_TIMEOUT_MS = 7_500;

export const AI_API_URL = process.env.EXPO_PUBLIC_AI_API_URL?.trim().replace(/\/+$/, '') || devServerOrigin(AI_PORT) || localOrigin(AI_PORT);

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);
  try {
    const response = await fetch(`${AI_API_URL}/api/valmax-ai${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Valmax AI ${response.status}`);
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export const valmaxAi: ValmaxMapAi = {
  summarizeRestaurant: (request: RestaurantSummaryRequest) => postJson<RemoteReviewSummary>('/restaurant-summary', request),
  askConcierge: (request: ConciergeRequest) => postJson<ConciergeResponse>('/concierge', request),
};
