import * as Location from 'expo-location';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Platform } from 'react-native';
import { Easing, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { HEADING } from '../config';
import type { Point } from '../logic/geometry';
import { bearingToMapAngle } from '../utils/gpsCalibration';

export interface PlayerHeading {
  angle: SharedValue<number>;
  shown: SharedValue<number>;
}

export interface HeadingTracker {
  heading: PlayerHeading;
  track: (p: Point, jump?: boolean) => void;
}

const DEG = 180 / Math.PI;

export function shortestTurn(from: number, to: number): number {
  return ((((to - from) % 360) + 540) % 360) - 180;
}

function normalize(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

export function usePlayerHeading(compass: boolean): HeadingTracker {
  const angle = useSharedValue(0);
  const shown = useSharedValue(0);
  const aim = useRef<number | null>(null);
  const at = useRef<Point | null>(null);
  const from = useRef<Point | null>(null);
  const movedAt = useRef(0);
  const bearing = useRef<number | null>(null);

  const turnTo = useCallback(
    (deg: number, duration: number) => {
      const current = aim.current;
      if (current === null) {
        aim.current = normalize(deg);
        angle.value = aim.current;
        shown.value = withTiming(1, { duration: HEADING.fadeInMs });
        return;
      }
      const delta = shortestTurn(current, deg);
      if (Math.abs(delta) < HEADING.minTurnDeg) return;
      aim.current = current + delta;
      angle.value = withTiming(aim.current, { duration, easing: Easing.out(Easing.quad) });
    },
    [angle, shown],
  );

  const track = useCallback(
    (p: Point, jump = false) => {
      at.current = p;
      const start = from.current;
      if (jump || !start) {
        from.current = p;
        return;
      }
      const dx = p.x - start.x;
      const dy = p.y - start.y;
      if (Math.hypot(dx, dy) < HEADING.minMovePx) return;
      from.current = p;
      movedAt.current = Date.now();
      turnTo(Math.atan2(dy, dx) * DEG + 90, HEADING.moveTurnMs);
    },
    [turnTo],
  );

  useEffect(() => {
    if (!compass || Platform.OS === 'web') return;
    let cancelled = false;
    let subscription: Location.LocationSubscription | null = null;
    bearing.current = null;
    const onHeading = ({ trueHeading, magHeading }: Location.LocationHeadingObject) => {
      const raw = trueHeading >= 0 ? trueHeading : magHeading;
      const prev = bearing.current;
      const smooth = prev === null ? raw : normalize(prev + HEADING.compassSmoothing * shortestTurn(prev, raw));
      bearing.current = smooth;
      const p = at.current;
      if (!p || Date.now() - movedAt.current < HEADING.stillMs) return;
      turnTo(bearingToMapAngle(p, smooth), HEADING.compassTurnMs);
    };
    Location.watchHeadingAsync(onHeading)
      .then((s) => {
        if (cancelled) s.remove();
        else subscription = s;
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [compass, turnTo]);

  const heading = useMemo(() => ({ angle, shown }), [angle, shown]);
  return { heading, track };
}
