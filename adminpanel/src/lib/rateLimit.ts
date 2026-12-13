const WINDOW_MS = 60_000;
const MAX_REQUESTS = 40;

const buckets = new Map<string, { startedAt: number; count: number }>();

export function clientKey(request: Request): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'local';
}

export function allowRequest(key: string, now: number = Date.now()): boolean {
  const bucket = buckets.get(key);
  if (!bucket || now - bucket.startedAt > WINDOW_MS) {
    buckets.set(key, { startedAt: now, count: 1 });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= MAX_REQUESTS;
}
