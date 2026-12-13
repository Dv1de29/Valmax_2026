import { corsJson, corsPreflight } from '@/lib/cors';
import { GeminiError, generateGeminiJson } from '@/lib/gemini';
import { allowRequest, clientKey } from '@/lib/rateLimit';
import {
  RESTAURANT_SUMMARY_PROMPT,
  RESTAURANT_SUMMARY_SCHEMA,
  parseRestaurantSummaryInput,
  restaurantSummaryContents,
  sanitizeRestaurantSummary,
} from '@/lib/valmaxAi';

const TIMEOUT_MS = 6_500;

export function OPTIONS() {
  return corsPreflight();
}

export async function POST(request: Request) {
  if (!allowRequest(clientKey(request))) return corsJson({ error: 'rate_limited', message: 'Too many requests.' }, 429);
  const input = parseRestaurantSummaryInput(await request.json().catch(() => null));
  if (!input) return corsJson({ error: 'invalid_request', message: 'restaurantName and at least one review are required.' }, 400);
  try {
    const raw = await generateGeminiJson({
      systemInstruction: RESTAURANT_SUMMARY_PROMPT,
      contents: restaurantSummaryContents(input),
      responseSchema: RESTAURANT_SUMMARY_SCHEMA,
      temperature: 0.4,
      maxOutputTokens: 800,
      timeoutMs: TIMEOUT_MS,
    });
    const summary = sanitizeRestaurantSummary(raw);
    if (!summary) return corsJson({ error: 'ai_invalid', message: 'Gemini returned an unusable summary.' }, 502);
    return corsJson(summary);
  } catch (error) {
    const status = error instanceof GeminiError ? error.status : 500;
    return corsJson({ error: 'ai_unavailable', message: error instanceof Error ? error.message : 'AI unavailable.' }, status);
  }
}
