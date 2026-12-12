import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { COMPLETE_AT_PERCENT, EXPLORE } from '../config';
import type { MapModel } from '../data/pins';
import { computeDiscoveredPercent } from '../logic/discovery';
import type { Point } from '../logic/geometry';
import { discoveredPinIdsFor, revealCirclesFor } from '../logic/reveal';
import { extendTrail, trailCircle } from '../logic/trail';
import { STORAGE_KEYS, loadJson, saveJson } from '../services/progressStorage';
import type { RevealCircle, SecretDropDto } from '../types';

export interface Exploration {
  /** Every fog hole: unlocked zones, collected packages and the walked trail. */
  revealCircles: RevealCircle[];
  /** 0–100 over the festival grounds; snaps to 100 at COMPLETE_AT_PERCENT. */
  discoveredPercent: number;
  /** Whole map uncovered: the fog layer fades out. */
  complete: boolean;
  discoveredPinIds: Set<string>;
  /** Clear fog along the walked segment a→b (inside the fence only). */
  walk: (a: Point, b: Point) => void;
  /** Demo: uncover the whole map at once. */
  revealAll: () => void;
  reset: () => void;
}

interface SavedTrail {
  points: [number, number][];
  revealedAll: boolean;
}

function isSavedTrail(v: unknown): v is SavedTrail {
  if (typeof v !== 'object' || v === null) return false;
  const o = v as { points?: unknown; revealedAll?: unknown };
  return (
    typeof o.revealedAll === 'boolean' &&
    Array.isArray(o.points) &&
    o.points.every((p) => Array.isArray(p) && p.length === 2 && typeof p[0] === 'number' && typeof p[1] === 'number')
  );
}

const SAVE_DEBOUNCE_MS = 500;

/**
 * The exploration the Map tab saved (walked trail as fog holes + the Unlock 100 % flag), for screens
 * outside the map, e.g. Home's map card, so they can show the same percent as the HUD. `null` if none.
 */
export async function loadSavedExploration(
  model: MapModel,
): Promise<{ trail: RevealCircle[]; revealedAll: boolean } | null> {
  const saved = await loadJson(STORAGE_KEYS.trail, isSavedTrail);
  if (!saved) return null;
  const radius = EXPLORE.trailRadius * model.shortSide;
  return { trail: saved.points.map(([x, y], i) => trailCircle(i, x, y, radius)), revealedAll: saved.revealedAll };
}

/**
 * Client-side Bump-style discovery: trail circles + zone reveals, measured over the festival grounds.
 * The trail (and the Unlock 100 % flag) is saved locally, so it survives app reloads.
 */
export function useExploration(model: MapModel, unlockedPinIds: Set<string>, drops: SecretDropDto[]): Exploration {
  const [trail, setTrail] = useState<RevealCircle[]>([]);
  const [revealedAll, setRevealedAll] = useState(false);
  const [restored, setRestored] = useState(false);
  // mirror of `trail` so many walk() calls between two renders all see the latest points
  const trailRef = useRef<RevealCircle[]>([]);

  const trailOpts = useMemo(
    () => ({
      radius: EXPLORE.trailRadius * model.shortSide,
      spacing: (EXPLORE.trailStepPercent / 100) * model.width,
      grounds: model.grounds,
    }),
    [model.shortSide, model.width, model.grounds],
  );

  // restore the saved trail once, keeping anything walked while it loaded
  useEffect(() => {
    let cancelled = false;
    void loadJson(STORAGE_KEYS.trail, isSavedTrail).then((saved) => {
      if (cancelled) return;
      if (saved) {
        const points = [...saved.points, ...trailRef.current.map((c): [number, number] => [c.cx, c.cy])];
        const merged = points.map(([x, y], i) => trailCircle(i, x, y, trailOpts.radius));
        trailRef.current = merged;
        setTrail(merged);
        setRevealedAll((v) => v || saved.revealedAll);
      }
      setRestored(true);
    });
    return () => {
      cancelled = true;
    };
  }, [trailOpts.radius]);

  useEffect(() => {
    if (!restored) return;
    const t = setTimeout(() => {
      void saveJson(STORAGE_KEYS.trail, { points: trail.map((c) => [Math.round(c.cx), Math.round(c.cy)]), revealedAll });
    }, SAVE_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [restored, trail, revealedAll]);

  const zoneCircles = useMemo(() => revealCirclesFor(model, unlockedPinIds, drops), [model, unlockedPinIds, drops]);
  const revealCircles = useMemo(() => [...zoneCircles, ...trail], [zoneCircles, trail]);
  const rawPercent = useMemo(() => computeDiscoveredPercent(model.domain, revealCircles), [model.domain, revealCircles]);
  const complete = revealedAll || rawPercent >= COMPLETE_AT_PERCENT;
  const discoveredPinIds = useMemo(
    () => (complete ? new Set(model.pins.map((p) => p.id)) : discoveredPinIdsFor(model, unlockedPinIds, revealCircles)),
    [complete, model, unlockedPinIds, revealCircles],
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
