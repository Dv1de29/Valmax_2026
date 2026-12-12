import * as Location from 'expo-location';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { Easing, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { EXPLORE } from '../config';
import type { MapModel } from '../data/pins';
import type { Point } from '../logic/geometry';
import type { GpsStatus, LocationSource, PlayerFix, VerificationProofDto } from '../types';

export interface UsePlayerLocationOptions {
  model: MapModel;
  /** Start position in source-image px (the entrance). */
  start: Point;
  /** Walk Mode: taps / arrow keys move the player and real GPS is ignored. */
  walkMode: boolean;
  /** Called with every new position; feed it to `useValmaxMap().actions.explore`. */
  onFix: (fix: PlayerFix) => void;
}

export interface PlayerLocation {
  /** Player position in source-image px, animated on the UI thread (drives the dot). */
  x: SharedValue<number>;
  y: SharedValue<number>;
  source: LocationSource;
  gpsStatus: GpsStatus;
  /** Latest on-site GPS position in source-image px (null when off-site or without GPS). */
  gpsPosition: Point | null;
  /** Current position, for event handlers. */
  getPosition: () => Point;
  /** Demo: walk the dot in a straight line to (x, y), clearing fog on the way. Ignored while GPS drives. */
  walkTo: (x: number, y: number) => void;
  /** Demo: jump to (x, y) without drawing a trail. Ignored while GPS drives. */
  teleport: (x: number, y: number) => void;
}

const DEMO_PROOF: VerificationProofDto = { method: 'DEMO' };
const GPS_GLIDE = { duration: 900, easing: Easing.linear };
/** Longest frame the walker integrates; the trail and proximity checks cover the whole step, so big steps are safe. */
const MAX_FRAME_S = 0.25;
const KEY_DIRS: Record<string, readonly [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  w: [0, -1],
  s: [0, 1],
  a: [-1, 0],
  d: [1, 0],
};

function keyOf(e: KeyboardEvent): string {
  return e.key.length === 1 ? e.key.toLowerCase() : e.key;
}

function isTyping(e: KeyboardEvent): boolean {
  const t = e.target;
  return t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));
}

/**
 * The player's position on the map: real GPS through expo-location when on site (native only), otherwise
 * simulated walking (Walk Mode taps, "Walk here", arrow keys / WASD on web).
 */
export function usePlayerLocation({ model, start, walkMode, onFix }: UsePlayerLocationOptions): PlayerLocation {
  const x = useSharedValue(start.x);
  const y = useSharedValue(start.y);
  const pos = useRef<Point>(start);
  const target = useRef<Point | null>(null);
  const keys = useRef(new Set<string>());
  /** True while GPS moves the dot; the first GPS fix after demo walking is a jump (no trail across the map). */
  const gpsDriving = useRef(false);
  const [gpsStatus, setGpsStatus] = useState<GpsStatus>(() => (Platform.OS === 'web' || !model.geo ? 'unavailable' : 'locating'));
  const [gpsPosition, setGpsPosition] = useState<Point | null>(null);
  const source: LocationSource = gpsStatus === 'onsite' && !walkMode ? 'gps' : 'demo';

  const onFixRef = useRef(onFix);
  const walkModeRef = useRef(walkMode);
  const sourceRef = useRef(source);
  useEffect(() => {
    onFixRef.current = onFix;
    walkModeRef.current = walkMode;
    sourceRef.current = source;
  });

  const clamp = useCallback(
    (p: Point): Point => ({ x: Math.min(Math.max(p.x, 0), model.width), y: Math.min(Math.max(p.y, 0), model.height) }),
    [model.width, model.height],
  );

  const moveTo = useCallback((p: Point, proof: VerificationProofDto, jump: boolean) => {
    pos.current = p;
    onFixRef.current({ x: p.x, y: p.y, proof, jump });
  }, []);

  // ------------------------------------------------------------ simulated walking (frame loop on the JS thread)
  const walker = useMemo(() => {
    const speed = EXPLORE.walkSpeed * model.shortSide;
    let frameId: number | null = null;
    let last = 0;
    const tick = () => {
      const now = performance.now();
      // time-based so slow frames don't slow the walk; capped so a stalled tab doesn't teleport the player
      const step = speed * Math.min(MAX_FRAME_S, (now - last) / 1000);
      last = now;
      const p = pos.current;
      let dx = 0;
      let dy = 0;
      for (const k of keys.current) {
        const dir = KEY_DIRS[k];
        if (dir) {
          dx += dir[0];
          dy += dir[1];
        }
      }
      let next: Point | null = null;
      if (dx !== 0 || dy !== 0) {
        target.current = null;
        const len = Math.hypot(dx, dy);
        next = { x: p.x + (dx / len) * step, y: p.y + (dy / len) * step };
      } else if (target.current) {
        const t = target.current;
        const dist = Math.hypot(t.x - p.x, t.y - p.y);
        if (dist <= step) {
          next = t;
          target.current = null;
        } else {
          next = { x: p.x + ((t.x - p.x) / dist) * step, y: p.y + ((t.y - p.y) / dist) * step };
        }
      }
      if (next) {
        const c = clamp(next);
        x.value = c.x;
        y.value = c.y;
        moveTo(c, DEMO_PROOF, false);
      }
      frameId = keys.current.size > 0 || target.current ? requestAnimationFrame(tick) : null;
    };
    return {
      start: () => {
        gpsDriving.current = false;
        if (frameId !== null) return;
        last = performance.now();
        frameId = requestAnimationFrame(tick);
      },
      stop: () => {
        target.current = null;
        if (frameId !== null) cancelAnimationFrame(frameId);
        frameId = null;
      },
    };
  }, [model.shortSide, clamp, moveTo, x, y]);

  useEffect(() => walker.stop, [walker]);

  const walkTo = useCallback(
    (tx: number, ty: number) => {
      if (sourceRef.current === 'gps') return;
      target.current = clamp({ x: tx, y: ty });
      walker.start();
    },
    [clamp, walker],
  );

  const teleport = useCallback(
    (tx: number, ty: number) => {
      if (sourceRef.current === 'gps') return;
      walker.stop();
      const p = clamp({ x: tx, y: ty });
      x.value = p.x;
      y.value = p.y;
      moveTo(p, DEMO_PROOF, true);
    },
    [clamp, moveTo, walker, x, y],
  );

  const getPosition = useCallback(() => pos.current, []);

  // ------------------------------------------------------------ arrow keys / WASD (web, Walk Mode)
  useEffect(() => {
    if (!walkMode || Platform.OS !== 'web' || typeof window === 'undefined') return;
    const held = keys.current;
    const down = (e: KeyboardEvent) => {
      const k = keyOf(e);
      if (!KEY_DIRS[k] || isTyping(e) || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      held.add(k);
      walker.start();
    };
    const up = (e: KeyboardEvent) => {
      held.delete(keyOf(e));
    };
    const clear = () => held.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
      held.clear();
    };
  }, [walkMode, walker]);

  // ------------------------------------------------------------ real GPS (iOS / Android)
  useEffect(() => {
    const geo = model.geo;
    if (Platform.OS === 'web' || !geo) return;
    let cancelled = false;
    let sub: Location.LocationSubscription | null = null;

    const onPosition = ({ coords }: Location.LocationObject) => {
      const p = geo.toImage(coords);
      const onsite = p.x >= 0 && p.y >= 0 && p.x <= model.width && p.y <= model.height;
      setGpsStatus(onsite ? 'onsite' : 'offsite');
      setGpsPosition(onsite ? p : null);
      if (!onsite || walkModeRef.current) {
        gpsDriving.current = false;
        return;
      }
      const jump = !gpsDriving.current;
      gpsDriving.current = true;
      walker.stop();
      x.value = jump ? p.x : withTiming(p.x, GPS_GLIDE);
      y.value = jump ? p.y : withTiming(p.y, GPS_GLIDE);
      const location = { latitude: coords.latitude, longitude: coords.longitude, accuracyMeters: coords.accuracy ?? undefined };
      moveTo(p, { method: 'GEOFENCE', location }, jump);
    };

    (async () => {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (cancelled) return;
        if (!permission.granted) {
          setGpsStatus('denied');
          return;
        }
        const s = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, distanceInterval: 2, timeInterval: 1000 }, onPosition);
        if (cancelled) s.remove();
        else sub = s;
      } catch {
        if (!cancelled) setGpsStatus('unavailable');
      }
    })();

    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, [model, moveTo, walker, x, y]);

  return { x, y, source, gpsStatus, gpsPosition, getPosition, walkTo, teleport };
}
