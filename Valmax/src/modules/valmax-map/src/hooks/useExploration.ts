import { useCallback, useMemo, useRef, useState } from 'react';
import { COMPLETE_AT_PERCENT, EXPLORE } from '../config';
import type { MapModel } from '../data/pins';
import { computeDiscoveredPercent } from '../logic/discovery';
import type { Point } from '../logic/geometry';
import { discoveredPinIdsFor, revealCirclesFor } from '../logic/reveal';
import { extendTrail } from '../logic/trail';
import type { RevealCircle, SecretDropDto } from '../types';

export interface Exploration {
  /** Every fog hole: unlocked zones, collected packages and the walked trail. */
  revealCircles: RevealCircle[];
  /** 0–100 over the festival grounds; snaps to 100 at COMPLETE_AT_PERCENT. */
  discoveredPercent: number;
  /** Whole map uncovered: the fog layer fades out. */
  complete: boolean;
  discoveredPinIds: Set<string>;
  /** Clear fog along the walked segment a→b. */
  walk: (a: Point, b: Point) => void;
  /** Demo: uncover the whole map at once. */
  revealAll: () => void;
  reset: () => void;
}

/** Client-side Bump-style discovery: trail circles + zone reveals, measured over the festival grounds. */
export function useExploration(model: MapModel, unlockedPinIds: Set<string>, drops: SecretDropDto[]): Exploration {
  const [trail, setTrail] = useState<RevealCircle[]>([]);
  const [revealedAll, setRevealedAll] = useState(false);
  // mirror of `trail` so many walk() calls between two renders all see the latest points
  const trailRef = useRef<RevealCircle[]>([]);

  const zoneCircles = useMemo(() => revealCirclesFor(model, unlockedPinIds, drops), [model, unlockedPinIds, drops]);
  const revealCircles = useMemo(() => [...zoneCircles, ...trail], [zoneCircles, trail]);
  const rawPercent = useMemo(() => computeDiscoveredPercent(model.domain, revealCircles), [model.domain, revealCircles]);
  const complete = revealedAll || rawPercent >= COMPLETE_AT_PERCENT;
  const discoveredPinIds = useMemo(
    () => (complete ? new Set(model.pins.map((p) => p.id)) : discoveredPinIdsFor(model, unlockedPinIds, revealCircles)),
    [complete, model, unlockedPinIds, revealCircles],
  );

  const trailOpts = useMemo(
    () => ({ radius: EXPLORE.trailRadius * model.shortSide, spacing: EXPLORE.trailSpacing * EXPLORE.trailRadius * model.shortSide }),
    [model.shortSide],
  );

  const walk = useCallback(
    (a: Point, b: Point) => {
      const next = extendTrail(trailRef.current, zoneCircles, a, b, trailOpts);
      if (next === trailRef.current) return;
      trailRef.current = next;
      setTrail(next);
    },
    [zoneCircles, trailOpts],
  );

  const revealAll = useCallback(() => setRevealedAll(true), []);
  const reset = useCallback(() => {
    trailRef.current = [];
    setTrail([]);
    setRevealedAll(false);
  }, []);

  return { revealCircles, discoveredPercent: complete ? 100 : rawPercent, complete, discoveredPinIds, walk, revealAll, reset };
}
