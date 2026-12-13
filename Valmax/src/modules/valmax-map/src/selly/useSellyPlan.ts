import { useCallback, useState, type RefObject } from 'react';
import type { MapPoint, MapViewportHandle } from '../components/MapViewport';
import type { ConciergeStop } from '../services/aiTypes';

export interface SellyPlan {
  stops: ConciergeStop[];
  origin: MapPoint;
}

const FOCUS_ZOOM = 2.2;

export function useSellyPlan(viewport: RefObject<MapViewportHandle | null>, getOrigin: () => MapPoint) {
  const [plan, setPlan] = useState<SellyPlan | null>(null);

  const frame = useCallback(
    (next: SellyPlan) => viewport.current?.fitTo([next.origin, ...next.stops.map((stop) => ({ xPercent: stop.x, yPercent: stop.y }))]),
    [viewport],
  );

  const present = useCallback(
    (stops: ConciergeStop[], focusIndex?: number) => {
      if (stops.length === 0) return;
      const next = { stops, origin: getOrigin() };
      setPlan(next);
      const focus = focusIndex === undefined ? undefined : stops[focusIndex];
      if (focus) viewport.current?.focusOn(focus.x, focus.y, FOCUS_ZOOM);
      else frame(next);
    },
    [frame, getOrigin, viewport],
  );

  const refit = useCallback(() => {
    if (plan) frame(plan);
  }, [frame, plan]);

  const clear = useCallback(() => setPlan(null), []);

  return { plan, present, refit, clear };
}
