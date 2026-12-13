import { corsJson, corsPreflight } from '@/lib/cors';
import { GeminiError, generateGeminiJson } from '@/lib/gemini';
import { allowRequest, clientKey } from '@/lib/rateLimit';
import { CONCIERGE_PROMPT, CONCIERGE_SCHEMA, conciergeContents, parseConciergeInput, sanitizeConcierge } from '@/lib/valmaxAi';

const TIMEOUT_MS = 7_000;

export function OPTIONS() {
  return corsPreflight();
}

export async function POST(request: Request) {
  if (!allowRequest(clientKey(request))) return corsJson({ error: 'rate_limited', message: 'Too many requests.' }, 429);
  const input = parseConciergeInput(await request.json().catch(() => null));
  if (!input) return corsJson({ error: 'invalid_request', message: 'message and context are required.' }, 400);
  try {
    const raw = await generateGeminiJson({
      systemInstruction: CONCIERGE_PROMPT,
      contents: conciergeContents(input),
      responseSchema: CONCIERGE_SCHEMA,
      temperature: 0.7,
      maxOutputTokens: 1200,
      timeoutMs: TIMEOUT_MS,
    });
    const answer = sanitizeConcierge(raw, input.context);
    if (!answer) return corsJson({ error: 'ai_invalid', message: 'Gemini returned an unusable answer.' }, 502);
    return corsJson(answer);
  } catch (error) {
    const status = error instanceof GeminiError ? error.status : 500;
    return corsJson({ error: 'ai_unavailable', message: error instanceof Error ? error.message : 'AI unavailable.' }, status);
  }
}
