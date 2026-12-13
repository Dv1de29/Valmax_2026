const COOLDOWN_MS = 30_000;

let failedAt = 0;

export function aiRecentlyFailed(now: number = Date.now()): boolean {
  return now - failedAt < COOLDOWN_MS;
}

export function markAiFailure(now: number = Date.now()): void {
  failedAt = now;
}

export function markAiSuccess(): void {
  failedAt = 0;
}

export function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error('failed'));
      },
    );
  });
}
