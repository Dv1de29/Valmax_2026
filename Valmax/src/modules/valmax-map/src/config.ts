import type { RadiusType } from './types';

/**
 * Viewport zoom. 1x = fitted: full-bleed cover on portrait phones, the whole map below the HUD on wide screens.
 * The max is relative to the cover size, so it is the same detail on every screen.
 */
export const ZOOM = {
  min: 1,
  maxOverCover: 3.5,
  step: 1.6,
  /** Mouse-wheel zoom per wheel pixel (web). Trackpad pinches (ctrl + wheel) use `pinchSensitivity`. */
  wheelSensitivity: 0.0015,
  pinchSensitivity: 0.01,
  /** Secondary pins appear once the map is zoomed past this scale. */
  secondaryPinsAt: 1.8,
} as const;

/**
 * Unlock radii as a fraction of the map's SHORT side (1500 px on the 2400×1500 render):
 * DISTRICT 0.20 = 300 px, LOCAL 0.09 = 135 px, GATE 0.18 = 270 px.
 */
export const UNLOCK_RADIUS: Record<RadiusType, number> = {
  GATE: 0.18,
  DISTRICT: 0.2,
  LOCAL: 0.09,
};

/** Share of the radius that counts as fully discovered (the gradient edge beyond it is soft fog). */
export const DISCOVERY_CORE = 0.8;

/** Sampling grid used for the % DISCOVERED metric (cells inside the festival fence only). */
export const DISCOVERY_GRID = { cols: 120, rows: 75 } as const;

/** % DISCOVERED snaps to 100 and the fog fades out once this share of the festival grounds is uncovered. */
export const COMPLETE_AT_PERCENT = 96;

export const UNLOCK_XP: Record<RadiusType, number> = {
  GATE: 0,
  DISTRICT: 250,
  LOCAL: 75,
};

/** Bump-style exploration. */
export const EXPLORE = {
  /** Fog cleared around every trail point, as a fraction of the map's short side: 0.07 = 105 px ≈ 40 m. */
  trailRadius: 0.07,
  /** A new trail point once the player is this far from every earlier one: 1.5 % of the map width = 36 px ≈ 13 m. */
  trailStepPercent: 1.5,
  /** Walking this close (real-world metres) to a Hidden Package collects it. */
  dropProximityM: 25,
  /** Simulated walking speed (Walk Mode, arrow keys), short sides per second: 0.16 = 240 px/s. */
  walkSpeed: 0.16,
  /** A failed automatic unlock / collect is retried after this long. */
  retryMs: 8000,
} as const;

/** Walking this close (real-world metres, measured on the ground) to a pin unlocks its zone automatically. */
export const UNLOCK_PROXIMITY_M: Record<RadiusType, number> = {
  GATE: 30,
  DISTRICT: 30,
  LOCAL: 18,
};

/** How a GPS stream is sampled and filtered (expo-location watchPositionAsync + anti-jitter). */
export interface GpsProfile {
  timeIntervalMs: number;
  distanceIntervalM: number;
  /** Readings less precise than this are ignored. */
  maxAccuracyM: number;
  /** EMA weight of the newest reading (0–1): lower = smoother, laggier. */
  smoothing: number;
}

/** Real festival GPS: strict, high-accuracy readings only. */
export const GPS_ONSITE: GpsProfile = { timeIntervalMs: 2000, distanceIntervalM: 3, maxAccuracyM: 25, smoothing: 0.4 };

/** "Anchor GPS here" (indoor demo): looser filter, faster sampling and lighter smoothing, so short walks register. */
export const GPS_ANCHOR: GpsProfile = { timeIntervalMs: 1000, distanceIntervalM: 1, maxAccuracyM: 85, smoothing: 0.7 };

/** Live GPS tracking. Calibration lives in utils/gpsCalibration.ts. */
export const GPS = {
  /** A reading this far from the smoothed position restarts the smoothing (first fix, long pause). */
  resmoothBeyondM: 150,
  /** Further than this from the grounds' centre is off-site without evaluating the mapper. */
  farOffsiteM: 2000,
  /** Entrances sit on the fence line: fixes this close outside it still count as on site (they just add no trail). */
  onsiteMarginM: 30,
  /** "Anchor GPS here" presets: one real metre counts this many metres on the festival map. */
  anchorScales: [10, 25, 50],
  defaultAnchorScale: 25,
} as const;

/** Pin unlocked at the start of a fresh session (main entrance); the player starts here. */
export const ENTRANCE_PIN_ID = 'acces_N';

/** Pin used as the bottleneck source by the organizer demo ("Nibiru Arena"). */
export const BOTTLENECK_SOURCE_PIN_ID = 'A';

export const DROP_REWARDS = {
  seed: { rewardXp: 300, multiplier: 1, perk: null as string | null },
  bottleneck: { rewardXp: 400, multiplier: 2, perk: 'FREE DRINK' },
  /** Fog cleared around a collected package, as a fraction of the map's short side. */
  revealRadius: 0.09,
} as const;

export const BANNER_DURATION_MS = 2600;
