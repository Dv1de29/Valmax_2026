import pinsJson from '../../assets/nibiru_pins.json';
import { DROP_REWARDS, UNLOCK_PROXIMITY_M, UNLOCK_RADIUS, UNLOCK_XP } from '../config';
import { buildDiscoveryDomain, type DiscoveryDomain } from '../logic/discovery';
import { fitSpotFootprints } from '../logic/spotFootprints';
import { CATEGORY_ORDER } from '../theme';
import type { MapPin, NibiruPinRaw, NibiruPinsFile, PinTier, RadiusType, RevealCircle } from '../types';
import { DROP_SPOTS, type DropSpot } from './dropSpots';
import { FESTIVAL_GROUNDS, type Polygon } from './grounds';
import { SPOT_FOOTPRINT_PX } from './spotFootprints';

/** The bundled nibiru_pins.json (2400×1500, same camera as the map renders). */
export const NIBIRU_PINS_FILE: NibiruPinsFile = pinsJson as unknown as NibiruPinsFile;

export interface ResolvedDropSpot extends DropSpot {
  xPercent: number;
  yPercent: number;
}

export interface MapModel {
  width: number;
  height: number;
  aspectRatio: number;
  /** Short side in px; unlock radii are fractions of it. */
  shortSide: number;
  pins: MapPin[];
  pinById: Record<string, MapPin>;
  /** Official categories present in the JSON, in chip order. */
  categories: string[];
  dropSpots: ResolvedDropSpot[];
  /** Festival fence in source-image pixels; % DISCOVERED is measured inside it. */
  grounds: Polygon;
  domain: DiscoveryDomain;
}

/**
 * The render's orthographic camera (tilt 46°) draws a point 1 scene unit higher 14.84 px further up, and the
 * grass top is at z = 0.15. Pins sit on top of their landmark, so their ground point is lower on the image.
 */
const PX_PER_UNIT_HEIGHT = 14.84;
const GROUND_Z = 0.15;

export function radiusTypeFor(raw: Pick<NibiruPinRaw, 'id' | 'tier'>): RadiusType {
  if (raw.id.startsWith('acces_')) return 'GATE';
  return raw.tier === 'primary' ? 'DISTRICT' : 'LOCAL';
}

export function normalizePin(raw: NibiruPinRaw, width: number, height: number): MapPin {
  const shortSide = Math.min(width, height);
  const radiusType = radiusTypeFor(raw);
  const tier: PinTier = raw.tier === 'primary' ? 'primary' : 'secondary';
  const xPx = typeof raw.xPx === 'number' ? raw.xPx : (raw.xPercent / 100) * width;
  const yPx = typeof raw.yPx === 'number' ? raw.yPx : (raw.yPercent / 100) * height;
  const lift = raw.world ? Math.max(0, raw.world.z - GROUND_Z) * PX_PER_UNIT_HEIGHT : 0;
  return {
    id: raw.id,
    code: raw.code ?? null,
    zone: raw.zone ?? raw.code ?? null,
    name: raw.name,
    officialName: raw.officialName ?? raw.name,
    category: raw.category,
    tier,
    xPercent: raw.xPercent,
    yPercent: raw.yPercent,
    xPx,
    yPx,
    radiusType,
    unlockRadiusPx: UNLOCK_RADIUS[radiusType] * shortSide,
    groundX: xPx,
    groundY: yPx + lift,
    proximityM: UNLOCK_PROXIMITY_M[radiusType],
    unlockXp: UNLOCK_XP[radiusType],
  };
}

export function pinCircle(pin: MapPin): RevealCircle {
  return { id: `pin:${pin.id}`, cx: pin.groundX, cy: pin.groundY, r: pin.unlockRadiusPx };
}

export function dropRevealRadiusPx(model: Pick<MapModel, 'shortSide'>): number {
  return DROP_REWARDS.revealRadius * model.shortSide;
}

export function buildMapModel(file: NibiruPinsFile = NIBIRU_PINS_FILE, grounds: Polygon = FESTIVAL_GROUNDS): MapModel {
  const width = file.width;
  const height = file.height;
  const shortSide = Math.min(width, height);
  const pins = fitSpotFootprints(
    file.pins.filter((p) => Number.isFinite(p.xPercent) && Number.isFinite(p.yPercent)).map((p) => normalizePin(p, width, height)),
    SPOT_FOOTPRINT_PX,
  );
  const pinById: Record<string, MapPin> = {};
  for (const p of pins) pinById[p.id] = p;

  const present = Array.from(new Set(pins.map((p) => p.category)));
  const categories = [
    ...CATEGORY_ORDER.filter((c) => present.includes(c)),
    ...present.filter((c) => !CATEGORY_ORDER.includes(c)).sort(),
  ];

  const dropSpots: ResolvedDropSpot[] = DROP_SPOTS.map((s) => {
    const anchor = pinById[s.anchorPinId];
    const xPercent = anchor ? anchor.xPercent + s.dxPercent : s.fallback.xPercent;
    const yPercent = anchor ? anchor.yPercent + s.dyPercent : s.fallback.yPercent;
    return { ...s, xPercent: clampPct(xPercent), yPercent: clampPct(yPercent) };
  });

  return {
    width,
    height,
    aspectRatio: width / height,
    shortSide,
    pins,
    pinById,
    categories,
    dropSpots,
    grounds,
    domain: buildDiscoveryDomain(width, height, grounds),
  };
}

function clampPct(v: number): number {
  return Math.min(98.5, Math.max(1.5, v));
}

/** Shared default model built from the bundled JSON. */
export const DEFAULT_MAP_MODEL: MapModel = buildMapModel(NIBIRU_PINS_FILE);
