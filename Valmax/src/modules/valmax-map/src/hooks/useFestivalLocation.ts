import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Easing, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { GPS } from '../config';
import type { MapModel } from '../data/pins';
import type { Point } from '../logic/geometry';
import type { GpsStatus, LocationSource, PlayerFix, VerificationProofDto } from '../types';
import { FESTIVAL_CENTER, NORTH_ENTRANCE, distanceMeters, gpsToPx, metersOutsideFestival, type LatLng } from '../utils/gpsCalibration';
import { useSimulatedWalk } from './useSimulatedWalk';

export interface UseFestivalLocationOptions {
  model: MapModel;
  /** Start position in source-image px (the entrance). */
  start: Point;
  /** Walk Mode: taps / arrow keys move the player and GPS is ignored. */
  walkMode: boolean;
  /** Called with every new position; feed it to `useValmaxMap().actions.explore`. */
  onFix: (fix: PlayerFix) => void;
}

export interface FestivalLocation {
  /** Player position in source-image px, animated on the UI thread (drives the dot). */
  x: SharedValue<number>;
  y: SharedValue<number>;
  source: LocationSource;
  /** Status of the (anchored, when anchored) GPS position. */
  gpsStatus: GpsStatus;
  /** Latest smoothed on-site GPS position in source-image px (null while off-site / without GPS). */
  gpsPosition: Point | null;
  anchored: boolean;
  /** Anchor the current real GPS fix to the North Entrance; real steps count GPS.anchorScale× on the map. */
  setAnchored: (on: boolean) => Promise<boolean>;
  /** Current position, for event handlers. */
  getPosition: () => Point;
  /** Demo: walk the dot in a straight line to (x, y). Ignored while GPS drives. */
  walkTo: (x: number, y: number) => void;
  /** Demo: jump to (x, y) without drawing a trail. Ignored while GPS drives. */
  teleport: (x: number, y: number) => void;
}

const DEMO_PROOF: VerificationProofDto = { method: 'DEMO' };
const GLIDE = { duration: GPS.timeIntervalMs * 0.9, easing: Easing.linear };

/**
 * The player's position on the festival map: live GPS (expo-location, filtered and smoothed) when on site,
 * GPS anchored to the North Entrance with scaled steps ("Anchor GPS here", hackathon demo), or simulated walking
 * (Walk Mode, off-site, no permission, desktop web).
 */
export function useFestivalLocation({ model, start, walkMode, onFix }: UseFestivalLocationOptions): FestivalLocation {
  const x = useSharedValue(start.x);
  const y = useSharedValue(start.y);
  const pos = useRef<Point>(start);
  const [gpsStatus, setGpsStatus] = useState<GpsStatus>('locating');
  const [gpsPosition, setGpsPosition] = useState<Point | null>(null);
  const [anchored, setAnchoredState] = useState(false);
  const source: LocationSource = walkMode || gpsStatus !== 'onsite' ? 'demo' : anchored ? 'anchor' : 'gps';

  /** Smoothed real GPS reading, the anchor's real origin, and whether GPS currently moves the dot. */
  const smoothed = useRef<{ lat: number; lng: number; accuracy?: number } | null>(null);
  const anchor = useRef<LatLng | null>(null);
  const gpsDriving = useRef(false);
  const onFixRef = useRef(onFix);
  const walkModeRef = useRef(walkMode);
  const sourceRef = useRef(source);
  useEffect(() => {
    onFixRef.current = onFix;
    walkModeRef.current = walkMode;
    sourceRef.current = source;
  });

  const { stop: stopWalking, walkTo: walkerTo, clamp } = useSimulatedWalk({
    model,
    x,
    y,
    pos,
    keyboard: walkMode,
    onStep: (p) => {
      gpsDriving.current = false;
      pos.current = p;
      onFixRef.current({ x: p.x, y: p.y, proof: DEMO_PROOF });
    },
  });

  /** Place the player from a smoothed real reading (anchored if anchoring is on). */
  const applyGps = useCallback(
    (reading: { lat: number; lng: number; accuracy?: number }) => {
      const a = anchor.current;
      const eff: LatLng = a
        ? { lat: NORTH_ENTRANCE.lat + GPS.anchorScale * (reading.lat - a.lat), lng: NORTH_ENTRANCE.lng + GPS.anchorScale * (reading.lng - a.lng) }
        : { lat: reading.lat, lng: reading.lng };
      const far = distanceMeters(eff.lat, eff.lng, FESTIVAL_CENTER.lat, FESTIVAL_CENTER.lng) > GPS.farOffsiteM;
      const p = far ? null : gpsToPx(eff.lat, eff.lng);
      const onsite = p !== null && metersOutsideFestival(p) <= GPS.onsiteMarginM;
      setGpsStatus(onsite ? 'onsite' : 'offsite');
      setGpsPosition(onsite ? p : null);
      if (!onsite || !p || walkModeRef.current) {
        gpsDriving.current = false;
        return;
      }
      const jump = !gpsDriving.current;
      gpsDriving.current = true;
      stopWalking();
      x.value = jump ? p.x : withTiming(p.x, GLIDE);
      y.value = jump ? p.y : withTiming(p.y, GLIDE);
      pos.current = p;
      const proof: VerificationProofDto = a
        ? DEMO_PROOF
        : { method: 'GEOFENCE', location: { latitude: reading.lat, longitude: reading.lng, accuracyMeters: reading.accuracy } };
      onFixRef.current({ x: p.x, y: p.y, proof, jump });
    },
    [stopWalking, x, y],
  );

  /** Anti-jitter: drop imprecise readings, then exponential moving average. */
  const onReading = useCallback(
    ({ coords }: Location.LocationObject) => {
      const accuracy = coords.accuracy ?? undefined;
      if (accuracy !== undefined && accuracy > GPS.maxAccuracyM) return;
      const prev = smoothed.current;
      const restart = !prev || distanceMeters(prev.lat, prev.lng, coords.latitude, coords.longitude) > GPS.resmoothBeyondM;
      const next = restart
        ? { lat: coords.latitude, lng: coords.longitude, accuracy }
        : {
            lat: prev.lat + GPS.smoothing * (coords.latitude - prev.lat),
            lng: prev.lng + GPS.smoothing * (coords.longitude - prev.lng),
            accuracy,
          };
      smoothed.current = next;
      applyGps(next);
    },
    [applyGps],
  );

  useEffect(() => {
    let cancelled = false;
    let sub: Location.LocationSubscription | null = null;
    (async () => {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (cancelled) return;
        if (!permission.granted) {
          setGpsStatus('denied');
          return;
        }
        const s = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.BestForNavigation, timeInterval: GPS.timeIntervalMs, distanceInterval: GPS.distanceIntervalM },
          onReading,
          () => {
            if (!cancelled) setGpsStatus('unavailable');
          },
        );
        if (cancelled) s.remove();
        else sub = s;
      } catch {
        // no geolocation (insecure web origin, desktop without location services, …): demo walking only
        if (!cancelled) setGpsStatus('unavailable');
      }
    })();
    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, [onReading]);

  // leaving Walk Mode hands the dot straight back to the last GPS reading
  useEffect(() => {
    if (!walkMode && smoothed.current) applyGps(smoothed.current);
  }, [walkMode, applyGps]);

  const setAnchored = useCallback(
    async (on: boolean): Promise<boolean> => {
      if (on && !smoothed.current) {
        try {
          const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
          smoothed.current = { lat: loc.coords.latitude, lng: loc.coords.longitude, accuracy: loc.coords.accuracy ?? undefined };
        } catch {
          return false;
        }
      }
      const here = smoothed.current;
      anchor.current = on && here ? { lat: here.lat, lng: here.lng } : null;
      setAnchoredState(anchor.current !== null);
      gpsDriving.current = false; // the next placement is a jump (to the North Entrance, or back to real GPS)
      if (here) applyGps(here);
      return anchor.current !== null || !on;
    },
    [applyGps],
  );

  const walkTo = useCallback(
    (tx: number, ty: number) => {
      if (sourceRef.current === 'demo') walkerTo(tx, ty);
    },
    [walkerTo],
  );

  const teleport = useCallback(
    (tx: number, ty: number) => {
      if (sourceRef.current !== 'demo') return;
      stopWalking();
      const p = clamp({ x: tx, y: ty });
      x.value = p.x;
      y.value = p.y;
      pos.current = p;
      onFixRef.current({ x: p.x, y: p.y, proof: DEMO_PROOF, jump: true });
    },
    [clamp, stopWalking, x, y],
  );

  const getPosition = useCallback(() => pos.current, []);

  return { x, y, source, gpsStatus, gpsPosition, anchored, setAnchored, getPosition, walkTo, teleport };
}
