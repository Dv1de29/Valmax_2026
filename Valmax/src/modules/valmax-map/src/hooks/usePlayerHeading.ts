import * as Location from 'expo-location';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Platform } from 'react-native';
import { Easing, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { HEADING } from '../config';
import type { Point } from '../logic/geometry';
import type { LocationSource } from '../types';
import { bearingToMapAngle } from '../utils/gpsCalibration';
import { DEG, blendUnit, normalizeDegrees, shortestTurn, vectorToMapAngle, type Vector } from '../utils/headingMath';

export { shortestTurn };

export interface PlayerHeading {
  angle: SharedValue<number>;
  shown: SharedValue<number>;
}

export type HeadingSource = 'move' | 'compass' | 'none';

export interface HeadingInfo {
  source: HeadingSource;
  degrees: number | null;
}

export interface HeadingTracker {
  heading: PlayerHeading;
  track: (p: Point, jump?: boolean) => void;
  getInfo: () => HeadingInfo;
}

export function usePlayerHeading(source: LocationSource): HeadingTracker {
  const angle = useSharedValue(0);
  const shown = useSharedValue(0);
  const aim = useRef<number | null>(null);
  const info = useRef<HeadingInfo>({ source: 'none', degrees: null });
  const at = useRef<Point | null>(null);
  const from = useRef<Point | null>(null);
  const moveVector = useRef<Vector | null>(null);
  const compassVector = useRef<Vector | null>(null);
  const movedAt = useRef(0);
  const compassAt = useRef(0);
  const sourceRef = useRef(source);

  useEffect(() => {
    sourceRef.current = source;
    moveVector.current = null;
    compassVector.current = null;
    from.current = at.current;
  }, [source]);

  const turnTo = useCallback(
    (degrees: number, duration: number, origin: Exclude<HeadingSource, 'none'>, deadband: number) => {
      const target = normalizeDegrees(degrees);
      const current = aim.current;
      const switching = info.current.source !== 'none' && info.current.source !== origin;
      info.current = { source: origin, degrees: target };
      if (current === null) {
        aim.current = target;
        angle.value = target;
        shown.value = withTiming(1, { duration: HEADING.fadeInMs });
        return;
      }
      const delta = shortestTurn(current, target);
      if (!switching && Math.abs(delta) < deadband) return;
      aim.current = current + delta;
      angle.value = withTiming(aim.current, { duration: switching ? HEADING.handoffMs : duration, easing: Easing.out(Easing.cubic) });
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
      const live = sourceRef.current !== 'demo';
      const dx = p.x - start.x;
      const dy = p.y - start.y;
      const distance = Math.hypot(dx, dy);
      if (distance < (live ? HEADING.minMovePxLive : HEADING.minMovePxDemo)) return;
      from.current = p;
      movedAt.current = Date.now();
      const direction = blendUnit(moveVector.current, { x: dx / distance, y: dy / distance }, live ? HEADING.moveSmoothingLive : 1);
      moveVector.current = direction;
      turnTo(vectorToMapAngle(direction.x, direction.y), HEADING.moveTurnMs, 'move', HEADING.moveDeadbandDeg);
    },
    [turnTo],
  );

  const compass = source !== 'demo' && Platform.OS !== 'web';

  useEffect(() => {
    if (!compass) return;
    let cancelled = false;
    let subscription: Location.LocationSubscription | null = null;
    const onHeading = ({ trueHeading, magHeading }: Location.LocationHeadingObject) => {
      const radians = (trueHeading >= 0 ? trueHeading : magHeading) / DEG;
      const smoothed = blendUnit(compassVector.current, { x: Math.sin(radians), y: Math.cos(radians) }, HEADING.compassSmoothing);
      compassVector.current = smoothed;
      const now = Date.now();
      const p = at.current;
      if (!p || now - movedAt.current < HEADING.stillMs || now - compassAt.current < HEADING.compassIntervalMs) return;
      compassAt.current = now;
      const bearing = normalizeDegrees(Math.atan2(smoothed.x, smoothed.y) * DEG);
      turnTo(bearingToMapAngle(p, bearing), HEADING.compassTurnMs, 'compass', HEADING.compassDeadbandDeg);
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

  const getInfo = useCallback(() => info.current, []);
  const heading = useMemo(() => ({ angle, shown }), [angle, shown]);
  return { heading, track, getInfo };
}
