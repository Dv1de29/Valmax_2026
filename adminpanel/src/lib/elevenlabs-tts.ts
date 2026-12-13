import crypto from 'crypto';

const MAX_CACHE_ENTRIES = 30;
const MAX_TEXT_LENGTH = 520;
const DEFAULT_MODEL_ID = 'eleven_multilingual_v2';

const globalStore = globalThis as typeof globalThis & {
  __valmaxTtsCache?: Map<string, Buffer>;
};

function getCache(): Map<string, Buffer> {
  if (!globalStore.__valmaxTtsCache) {
    globalStore.__valmaxTtsCache = new Map<string, Buffer>();
  }
  return globalStore.__valmaxTtsCache;
}

function normalizeForRomanianTts(raw: string): string {
  return raw
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/(\d+)\.(\d+)/g, '$1 virgulă $2')
    .replace(/\+(\d+)\s*XP/gi, 'plus $1 puncte')
    .replace(/\bXP\b/gi, 'puncte')
    .replace(/(\d+)\s*min\b/gi, '$1 minute')
    .replace(/★/g, ' stele')
    .replace(/→/g, ', apoi ')
    .replace(/[·|]/g, ', ')
    .replace(/\s+([,.;!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_TEXT_LENGTH);
}

export function getCachedTtsAudio(id: string): Buffer | null {
  if (!/^[a-f0-9]{16}$/.test(id)) {
    return null;
  }
  return getCache().get(id) ?? null;
}

export async function synthesizeSellySpeech(rawText: string): Promise<{ id: string } | null> {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  const voiceId = process.env.ELEVENLABS_VOICE_ID?.trim();
  if (!apiKey || !voiceId) {
    return null;
  }

  const text = normalizeForRomanianTts(rawText);
  if (!text) {
    return null;
  }

  const modelId = process.env.ELEVENLABS_MODEL_ID?.trim() || DEFAULT_MODEL_ID;
  const id = crypto
    .createHash('sha256')
    .update(`${voiceId}:${modelId}:v3:${text}`)
    .digest('hex')
    .slice(0, 16);

  const cache = getCache();
  const existing = cache.get(id);
  if (existing) {
    cache.delete(id);
    cache.set(id, existing);
    return { id };
  }

  try {
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify({
          text,
          model_id: modelId,
          voice_settings: {
            stability: 0.58,
            similarity_boost: 0.78,
            style: 0.05,
            speed: 0.88,
            use_speaker_boost: true,
          },
        }),
        signal: AbortSignal.timeout(12000),
      },
    );

    if (!response.ok) {
      return null;
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length === 0) {
      return null;
    }

    cache.set(id, buffer);
    while (cache.size > MAX_CACHE_ENTRIES) {
      const oldestKey = cache.keys().next().value;
      if (!oldestKey) break;
      cache.delete(oldestKey);
    }

    return { id };
  } catch {
    return null;
  }
}