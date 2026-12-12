import { useEffect, useState } from 'react';

/**
 * Whole seconds left until `until` (ISO time), ticking every second; 0 once it's passed and
 * `null` without a target.
 */
export function useCountdown(until: string | null | undefined): number | null {
  const target = until ? Date.parse(until) : null;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (target === null) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [target]);

  return target === null ? null : Math.max(0, Math.ceil((target - now) / 1000));
}

/** `12:05` for 725 seconds. */
export function formatMinutesSeconds(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}
