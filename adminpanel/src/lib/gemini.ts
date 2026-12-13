import { promises as fs } from 'fs';
import path from 'path';

export const DEFAULT_GEMINI_MODEL = 'gemini-3.1-flash-lite-preview';

export class GeminiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export interface GeminiJsonRequest {
  systemInstruction: string;
  contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>;
  responseSchema: Record<string, unknown>;
  temperature: number;
  maxOutputTokens: number;
  timeoutMs: number;
}

interface GeminiJsonResponse {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  error?: { message?: string };
}

async function readKeyFromEnvFile(filePath: string, keyNames: string[]): Promise<string | null> {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      for (const keyName of keyNames) {
        if (trimmed.startsWith(`${keyName}=`)) {
          const value = trimmed.slice(keyName.length + 1).trim();
          if (value) return value;
        }
      }
    }
  } catch {
    return null;
  }
  return null;
}

export async function resolveGeminiApiKey(): Promise<string | null> {
  const envKey = process.env.GEMINI_API_KEY?.trim();
  if (envKey) return envKey;
  const localEnvKey = await readKeyFromEnvFile(path.resolve(process.cwd(), '.env.local'), ['GEMINI_API_KEY']);
  if (localEnvKey) return localEnvKey;
  return readKeyFromEnvFile(path.resolve(process.cwd(), '..', 'backend', '.env'), ['app.gemini.api-key']);
}

export function geminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
}

export function geminiEndpoint(model: string = geminiModel()): string {
  return `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
}

export async function generateGeminiJson(request: GeminiJsonRequest): Promise<unknown> {
  const apiKey = await resolveGeminiApiKey();
  if (!apiKey) throw new GeminiError('Gemini API key is not configured.', 503);

  let response: Response;
  try {
    response = await fetch(geminiEndpoint(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: request.systemInstruction }] },
        contents: request.contents,
        generationConfig: {
          temperature: request.temperature,
          maxOutputTokens: request.maxOutputTokens,
          responseMimeType: 'application/json',
          responseSchema: request.responseSchema,
        },
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(request.timeoutMs),
    });
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
    throw new GeminiError(timedOut ? 'Gemini timed out.' : 'Could not reach Google AI Studio.', timedOut ? 504 : 502);
  }

  const data = (await response.json().catch(() => ({}))) as GeminiJsonResponse;
  if (!response.ok) throw new GeminiError(data.error?.message || 'Gemini request failed.', 502);

  const text = (data.candidates?.[0]?.content?.parts ?? []).map((part) => part.text ?? '').join('').trim();
  if (!text) throw new GeminiError('Gemini returned no content.', 502);
  try {
    return JSON.parse(text);
  } catch {
    throw new GeminiError('Gemini returned invalid JSON.', 502);
  }
}
