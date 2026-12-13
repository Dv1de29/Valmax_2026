import { useEffect, useReducer } from 'react';

/**
 * Re-renders the calling component every `ms` while `active`: for small live readouts (GPS age, distance) that
 * read refs, so the data source never has to push React state into the whole map.
 */
export function useTick(ms: number, active = true): void {
  const [, tick] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(tick, ms);
    return () => clearInterval(id);
  }, [ms, active]);
}
