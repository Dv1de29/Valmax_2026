import type { RadiusType } from './types';

/** Viewport zoom bounds and behaviour. */
export const ZOOM = {
  min: 1,
  max: 4,
  doubleTap: 2.4,
  step: 1.6,
  /** Secondary pins appear once the map is zoomed past this scale. */
  secondaryPinsAt: 1.8,
} as const;

/**
 * Unlock radii as a fraction of the map's SHORT side (1500 px on the 2400×1500 render):
 * DISTRICT 0.20 = 300 px, LOCAL 0.09 = 135 px, GATE 0.18 = 270 px.
 * Measured on nibiru_pins.json: start (entrance only) ≈ 6 % discovered, one district ≈ +10 %,
 * all primary hubs ≈ 90 %.
 */
export const UNLOCK_RADIUS: Record<RadiusType, number> = {
  GATE: 0.18,
  DISTRICT: 0.2,
  LOCAL: 0.09,
};

/** Share of the radius that counts as fully discovered (the gradient edge beyond it is soft fog). */
export const DISCOVERY_CORE = 0.8;

/** Sampling grid used for the % DISCOVERED metric. */
export const DISCOVERY_GRID = { cols: 120, rows: 75 } as const;

export const UNLOCK_XP: Record<RadiusType, number> = {
  GATE: 0,
  DISTRICT: 250,
  LOCAL: 75,
};

/** Pin unlocked at the start of a fresh session (main entrance). */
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
