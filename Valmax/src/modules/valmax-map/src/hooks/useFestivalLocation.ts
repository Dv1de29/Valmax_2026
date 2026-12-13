import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Easing, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { GPS, GPS_ANCHOR, GPS_ONSITE, type GpsProfile } from '../config';
import type { MapModel } from '../data/pins';
import type { Point } from '../logic/geometry';
import type { GpsStatus, LocationSource, PlayerFix, VerificationProofDto } from '../types';
import { FESTIVAL_CENTER, NORTH_ENTRANCE, distanceMeters, gpsToPx, metersOutsideFestival, type LatLng } from '../utils/gpsCalibration';
import { usePlayerHeading, type HeadingInfo, type PlayerHeading } from './usePlayerHeading';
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

/** Live GPS health, read on demand (never pushed into React state, so GPS ticks don't re-render the map). */
export interface GpsDiagnostics {
  /** When the last accepted fix arrived (ms since epoch), or null. */
  lastFixAt: number | null;
  /** Its reported accuracy (m). */
  accuracyM: number | null;
  /** How old the fix already was when it reached the app (OS / hardware delay), ms. */
  osDelayMs: number | null;
  /** Readings dropped by the accuracy filter since the current profile started. */
  dropped: number;
  ticks: number;
  /** Profile in use: anchor (indoor) or on-site (strict). */
  profile: 'anchor' | 'onsite';
}

export interface FestivalLocation {
  /** Player position in source-image px, animated on the UI thread (drives the dot). */
  x: SharedValue<number>;
  y: SharedValue<number>;
  heading: PlayerHeading;
  source: LocationSource;
  /** Status of the (anchored, when anchored) GPS position. */
  gpsStatus: GpsStatus;
  /** Latest on-site GPS position in source-image px (null while off-site / without GPS), for event handlers. */
  getGpsPosition: () => Point | null;
  getDiagnostics: () => GpsDiagnostics;
  getHeading: () => HeadingInfo;
  anchored: boolean;
  /**
   * on: (re-)anchor the current real GPS fix to the North Entrance (call again to re-anchor where you stand);
   * off: back to plain GPS. Resolves false when no fix could be read.
   */
  setAnchored: (on: boolean) => Promise<boolean>;
  /** One real metre counts this many metres on the map while anchored. */
  anchorScale: number;
  /** Change the multiplier; the player stays where they are on the map. */
  setAnchorScale: (scale: number) => void;
  /** Current position, for event handlers. */
  getPosition: () => Point;
  /** Demo: walk the dot in a straight line to (x, y). Ignored while GPS drives. */
  walkTo: (x: number, y: number) => void;
  /** Demo: jump to (x, y) without drawing a trail. Ignored while GPS drives. */
  teleport: (x: number, y: number) => void;
}

const DEMO_PROOF: VerificationProofDto = { method: 'DEMO' };

type Reading = { lat: number; lng: number; accuracy?: number };

function locationAccuracy(p: GpsProfile): Location.LocationAccuracy {
  return p.accuracy === 'high' ? Location.Accuracy.High : Location.Accuracy.BestForNavigation;
}

/**
 * The player's position on the festival map: live GPS (expo-location, filtered and smoothed) when on site,
 * GPS anchored to the North Entrance with scaled steps ("Anchor GPS here", hackathon demo), or simulated walking
 * (Walk Mode, off-site, no permission, desktop web).
 *
 * A GPS tick only writes refs and the dot's shared values (plus the trail / unlocks through `onFix`); the only
 * React state is the on-site / off-site status, which rarely changes.
 */
export function useFestivalLocation({ model, start, walkMode, onFix }: UseFestivalLocationOptions): FestivalLocation {
  const x = useSharedValue(start.x);
  const y = useSharedValue(start.y);
  const pos = useRef<Point>(start);
  const [gpsStatus, setGpsStatus] = useState<GpsStatus>('locating');
  const [anchored, setAnchoredState] = useState(false);
  const [anchorScale, setAnchorScaleState] = useState<number>(GPS.defaultAnchorScale);
  const source: LocationSource = walkMode || gpsStatus !== 'onsite' ? 'demo' : anchored ? 'anchor' : 'gps';

  /** Latest real reading (smoothed on site), the anchor's real origin, and whether GPS currently moves the dot. */
  const smoothed = useRef<Reading | null>(null);
  const anchor = useRef<LatLng | null>(null);
  const scaleRef = useRef<number>(GPS.defaultAnchorScale);
  const gpsDriving = useRef(false);
  const gpsPosition = useRef<Point | null>(null);
  const diagnostics = useRef<GpsDiagnostics>({ lastFixAt: null, accuracyM: null, osDelayMs: null, dropped: 0, ticks: 0, profile: 'onsite' });
  const onFixRef = useRef(onFix);
  const walkModeRef = useRef(walkMode);
  const sourceRef = useRef(source);
  useEffect(() => {
    onFixRef.current = onFix;
    walkModeRef.current = walkMode;
    sourceRef.current = source;
  });

  const { heading, track, getInfo: getHeading } = usePlayerHeading(source);
  const report = useCallback(
    (fix: PlayerFix) => {
      track(fix, fix.jump);
      onFixRef.current(fix);
    },
    [track],
  );

  const { stop: stopWalking, walkTo: walkerTo, clamp } = useSimulatedWalk({
    model,
    x,
    y,
    pos,
    keyboard: walkMode,
    onStep: (p) => {
      gpsDriving.current = false;
      pos.current = p;
      report({ x: p.x, y: p.y, proof: DEMO_PROOF });
    },
  });

  /** Place the player from a real reading (anchored if anchoring is on). */
  const applyGps = useCallback(
    (reading: Reading) => {
      const a = anchor.current;
      const k = scaleRef.current;
      const eff: LatLng = a
        ? { lat: NORTH_ENTRANCE.lat + k * (reading.lat - a.lat), lng: NORTH_ENTRANCE.lng + k * (reading.lng - a.lng) }
        : { lat: reading.lat, lng: reading.lng };
      const far = !a && distanceMeters(eff.lat, eff.lng, FESTIVAL_CENTER.lat, FESTIVAL_CENTER.lng) > GPS.farOffsiteM;
      const p = far ? null : a ? clamp(gpsToPx(eff.lat, eff.lng)) : gpsToPx(eff.lat, eff.lng);
      const onsite = p !== null && (a !== null || metersOutsideFestival(p) <= GPS.onsiteMarginM);
      setGpsStatus(onsite ? 'onsite' : 'offsite'); // same value → React bails out, no render
      gpsPosition.current = onsite ? p : null;
      if (!onsite || !p || walkModeRef.current) {
        gpsDriving.current = false;
        return;
      }
      const jump = !gpsDriving.current;
      gpsDriving.current = true;
      stopWalking();
      // the dot starts gliding on the UI thread the moment the fix arrives
      const glide = { duration: (a ? GPS_ANCHOR : GPS_ONSITE).glideMs, easing: Easing.out(Easing.quad) };
      x.value = jump ? p.x : withTiming(p.x, glide);
      y.value = jump ? p.y : withTiming(p.y, glide);
      pos.current = p;
      const proof: VerificationProofDto = a
        ? DEMO_PROOF
        : { method: 'GEOFENCE', location: { latitude: reading.lat, longitude: reading.lng, accuracyMeters: reading.accuracy } };
      report({ x: p.x, y: p.y, proof, jump });
    },
    [clamp, report, stopWalking, x, y],
  );

  /** Anti-jitter: drop imprecise readings, then (on site only) an exponential moving average. */
  const onReading = useCallback(
    ({ coords, timestamp }: Location.LocationObject) => {
      const { maxAccuracyM, smoothing } = anchor.current ? GPS_ANCHOR : GPS_ONSITE;
      const accuracy = coords.accuracy ?? undefined;
      const diag = diagnostics.current;
      diag.ticks += 1;
      if (accuracy !== undefined && accuracy > maxAccuracyM) {
        diag.dropped += 1;
        return;
      }
      const now = Date.now();
      diag.lastFixAt = now;
      diag.accuracyM = accuracy ?? null;
      diag.osDelayMs = Math.max(0, now - timestamp);
      const prev = smoothed.current;
      const restart = smoothing >= 1 || !prev || distanceMeters(prev.lat, prev.lng, coords.latitude, coords.longitude) > GPS.resmoothBeyondM;
      const next: Reading = restart
        ? { lat: coords.latitude, lng: coords.longitude, accuracy }
        : {
            lat: prev.lat + smoothing * (coords.latitude - prev.lat),
            lng: prev.lng + smoothing * (coords.longitude - prev.lng),
            accuracy,
          };
      smoothed.current = next;
      applyGps(next);
    },
    [applyGps],
  );

  // (re)subscribe with the active profile: anchoring switches between strict and indoor settings
  useEffect(() => {
    const profile = anchored ? GPS_ANCHOR : GPS_ONSITE;
    diagnostics.current = { ...diagnostics.current, dropped: 0, profile: anchored ? 'anchor' : 'onsite' };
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
          { accuracy: locationAccuracy(profile), timeInterval: profile.timeIntervalMs, distanceInterval: profile.distanceIntervalM },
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
  }, [anchored, onReading]);

  // leaving Walk Mode hands the dot straight back to the last GPS reading
  useEffect(() => {
    if (!walkMode && smoothed.current) applyGps(smoothed.current);
  }, [walkMode, applyGps]);

  /** Latest reading, or a fresh one-off fix when none passed the filter yet. */
  const currentReading = useCallback(async (): Promise<Reading | null> => {
    if (smoothed.current) return smoothed.current;
    try {
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      smoothed.current = { lat: loc.coords.latitude, lng: loc.coords.longitude, accuracy: loc.coords.accuracy ?? undefined };
      return smoothed.current;
    } catch {
      return null;
    }
  }, []);

  const setAnchored = useCallback(
    async (on: boolean): Promise<boolean> => {
      const here = on ? await currentReading() : smoothed.current;
      if (on && !here) return false;
      anchor.current = on && here ? { lat: here.lat, lng: here.lng } : null;
      setAnchoredState(on);
      gpsDriving.current = false; // the next placement is a jump (to the North Entrance, or back to real GPS)
      if (here) applyGps(here);
      return true;
    },
    [applyGps, currentReading],
  );

  const setAnchorScale = useCallback((next: number) => {
    const prevScale = scaleRef.current;
    scaleRef.current = next;
    setAnchorScaleState(next);
    // re-base the anchor so the current reading maps to the same spot: the dot doesn't jump
    const a = anchor.current;
    const cur = smoothed.current;
    if (a && cur) {
      const r = prevScale / next;
      anchor.current = { lat: cur.lat - r * (cur.lat - a.lat), lng: cur.lng - r * (cur.lng - a.lng) };
    }
  }, []);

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
      report({ x: p.x, y: p.y, proof: DEMO_PROOF, jump: true });
    },
    [clamp, report, stopWalking, x, y],
  );

  const getPosition = useCallback(() => pos.current, []);
  const getGpsPosition = useCallback(() => gpsPosition.current, []);
  const getDiagnostics = useCallback(() => diagnostics.current, []);

  return {
    x,
    y,
    heading,
    source,
    gpsStatus,
    getGpsPosition,
    getDiagnostics,
    getHeading,
    anchored,
    setAnchored,
    anchorScale,
    setAnchorScale,
    getPosition,
    walkTo,
    teleport,
  };
}
