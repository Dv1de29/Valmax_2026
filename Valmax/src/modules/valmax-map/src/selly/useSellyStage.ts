import { useCallback, useMemo, useState, type RefObject } from 'react';
import type { SharedValue } from 'react-native-reanimated';
import type { MapPoint, MapViewportHandle } from '../components/MapViewport';
import { MAIN_STAGE_PIN_ID } from '../config';
import type { MapModel } from '../data/pins';
import type { Point } from '../logic/geometry';
import { pickNextZone } from '../logic/reveal';
import type { SecretDropDto } from '../types';
import { EXPLORE_GOAL_PERCENT, SELLY_TASKS, type SellyTarget, type SellyTaskId } from './sellyScript';

const GLIDE_MS = 1100;

export interface SellyTask {
  id: SellyTaskId;
  label: string;
  color: string;
  target: SellyTarget;
  done: boolean;
}

export interface SellyStage {
  tasks: SellyTask[];
  mainStage: MapPoint | null;
  spotlight: boolean;
  setSpotlight: (on: boolean) => void;
  glideTo: (target: SellyTarget, minZoom?: number) => boolean;
  glideHome: () => void;
}

export interface UseSellyStageOptions {
  model: MapModel;
  unlockedPinIds: Set<string>;
  discoveredPinIds: Set<string>;
  drops: SecretDropDto[];
  discoveredPercent: number;
  getPosition: () => Point;
  viewport: RefObject<MapViewportHandle | null>;
  scale: SharedValue<number>;
}

export function useSellyStage({
  model,
  unlockedPinIds,
  discoveredPinIds,
  drops,
  discoveredPercent,
  getPosition,
  viewport,
  scale,
}: UseSellyStageOptions): SellyStage {
  const [spotlight, setSpotlight] = useState(false);
  const mainStagePin = model.pinById[MAIN_STAGE_PIN_ID];
  const mainStage = useMemo(() => (mainStagePin ? { xPercent: mainStagePin.xPercent, yPercent: mainStagePin.yPercent } : null), [mainStagePin]);

  const mainStageUnlocked = unlockedPinIds.has(MAIN_STAGE_PIN_ID);
  const packageCollected = drops.some((d) => d.status === 'COLLECTED');
  const explored = discoveredPercent >= EXPLORE_GOAL_PERCENT;
  const tasks = useMemo(() => {
    const done: Record<SellyTaskId, boolean> = { mainStage: mainStageUnlocked, package: packageCollected, explore: explored };
    return SELLY_TASKS.map((t) => ({ ...t, done: done[t.id] }));
  }, [mainStageUnlocked, packageCollected, explored]);

  const pointFor = useCallback(
    (target: SellyTarget): MapPoint | null => {
      if (target === 'mainStage') return mainStage;
      const at = getPosition();
      if (target === 'nextZone') {
        const pin = pickNextZone(model, at, unlockedPinIds, discoveredPinIds);
        return pin ? { xPercent: pin.xPercent, yPercent: pin.yPercent } : null;
      }
      const distance = (d: SecretDropDto) => Math.hypot((d.xPercent / 100) * model.width - at.x, (d.yPercent / 100) * model.height - at.y);
      const nearest = drops
        .filter((d) => d.status === 'ACTIVE')
        .reduce<SecretDropDto | null>((best, d) => (!best || distance(d) < distance(best) ? d : best), null);
      return nearest ? { xPercent: nearest.xPercent, yPercent: nearest.yPercent } : null;
    },
    [mainStage, getPosition, model, unlockedPinIds, discoveredPinIds, drops],
  );

  const glideTo = useCallback(
    (target: SellyTarget, minZoom = 0) => {
      const p = pointFor(target);
      if (!p) return false;
      viewport.current?.focusOn(p.xPercent, p.yPercent, Math.max(scale.value, minZoom), GLIDE_MS);
      return true;
    },
    [pointFor, scale, viewport],
  );

  const glideHome = useCallback(() => {
    const at = getPosition();
    viewport.current?.focusOn((100 * at.x) / model.width, (100 * at.y) / model.height, scale.value, GLIDE_MS);
  }, [getPosition, model, scale, viewport]);

  return useMemo(
    () => ({ tasks, mainStage, spotlight, setSpotlight, glideTo, glideHome }),
    [tasks, mainStage, spotlight, glideTo, glideHome],
  );
}
