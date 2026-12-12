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

/** Bump-style exploration, as fractions of the map's short side (1500 px). */
export const EXPLORE = {
  /** Fog cleared around every point of the walked trail: 0.07 = 105 px. */
  trailRadius: 0.07,
  /** A new trail point is dropped once the player is this far (× trailRadius) from every earlier one. */
  trailSpacing: 0.5,
  /** Walking this close to a Hidden Package collects it: 0.05 = 75 px. */
  dropProximity: 0.05,
  /** Simulated walking speed (Walk Mode, arrow keys), short sides per second: 0.16 = 240 px/s. */
  walkSpeed: 0.16,
  /** A failed automatic unlock / collect is retried after this long. */
  retryMs: 8000,
} as const;

/** Walking this close to a pin unlocks its zone automatically (no QR): 0.06 = 90 px ≈ 30 m. */
export const UNLOCK_PROXIMITY: Record<RadiusType, number> = {
  GATE: 0.06,
  DISTRICT: 0.06,
  LOCAL: 0.035,
};

/**
 * GPS → map calibration. The Blender scene behind nibiru_pins.json has +x pointing east and +y north, and every pin
 * carries its scene position (`world`), so a GPS fix is turned into scene units and then into image pixels.
 * The values below are an estimate: calibrate them on site (stand on a known pin, nudge the origin until the
 * player dot lands on it). Fixes that fall outside the 2400×1500 render count as off-site.
 */
export const GEO_REFERENCE = {
  /** Latitude / longitude of the scene origin (world 0, 0: the middle of the festival grounds). */
  originLatitude: 43.9605,
  originLongitude: 28.6395,
  /** Real-world metres per scene unit. */
  metersPerUnit: 6.5,
  /** Compass bearing of the scene's +y axis (0 = true north, clockwise). */
  northBearingDeg: 0,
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
