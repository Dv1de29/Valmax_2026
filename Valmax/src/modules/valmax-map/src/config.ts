import type { RadiusType } from './types';

/** Viewport zoom bounds and behaviour. 1x = the whole map fits between the HUD and the bottom edge. */
export const ZOOM = {
  min: 1,
  max: 6,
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

/** Live GPS tracking (expo-location). Calibration lives in utils/gpsCalibration.ts. */
export const GPS = {
  /** watchPositionAsync throttling. */
  timeIntervalMs: 2000,
  distanceIntervalM: 3,
  /** Readings less precise than this are ignored. */
  maxAccuracyM: 25,
  /** EMA weight of the newest reading (0–1): lower = smoother, laggier. */
  smoothing: 0.4,
  /** A reading this far from the smoothed position restarts the smoothing (first fix, long pause). */
  resmoothBeyondM: 150,
  /** Further than this from the grounds' centre is off-site without evaluating the mapper. */
  farOffsiteM: 2000,
  /** Entrances sit on the fence line: fixes this close outside it still count as on site (they just add no trail). */
  onsiteMarginM: 30,
  /** "Anchor GPS here": real walking deltas are multiplied by this on the festival map. */
  anchorScale: 5,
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
