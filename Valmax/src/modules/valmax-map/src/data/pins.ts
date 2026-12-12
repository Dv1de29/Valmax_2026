import pinsJson from '../../assets/nibiru_pins.json';
import { DROP_REWARDS, UNLOCK_PROXIMITY, UNLOCK_RADIUS, UNLOCK_XP } from '../config';
import { buildDiscoveryDomain, type DiscoveryDomain } from '../logic/discovery';
import { createGeoMapper, type GeoMapper } from '../logic/geo';
import { CATEGORY_ORDER } from '../theme';
import type { MapPin, NibiruPinRaw, NibiruPinsFile, PinTier, RadiusType, RevealCircle } from '../types';
import { DROP_SPOTS, type DropSpot } from './dropSpots';
import { FESTIVAL_GROUNDS, type Polygon } from './grounds';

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
  /** GPS ↔ map conversions, or null when the pins carry no scene (`world`) positions. */
  geo: GeoMapper | null;
}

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
    proximityPx: UNLOCK_PROXIMITY[radiusType] * shortSide,
    unlockXp: UNLOCK_XP[radiusType],
  };
}

export function pinCircle(pin: MapPin): RevealCircle {
  return { id: `pin:${pin.id}`, cx: pin.xPx, cy: pin.yPx, r: pin.unlockRadiusPx };
}

export function dropRevealRadiusPx(model: Pick<MapModel, 'shortSide'>): number {
  return DROP_REWARDS.revealRadius * model.shortSide;
}

export function buildMapModel(file: NibiruPinsFile = NIBIRU_PINS_FILE, grounds: Polygon = FESTIVAL_GROUNDS): MapModel {
  const width = file.width;
  const height = file.height;
  const shortSide = Math.min(width, height);
  const pins = file.pins
    .filter((p) => Number.isFinite(p.xPercent) && Number.isFinite(p.yPercent))
    .map((p) => normalizePin(p, width, height));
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
    geo: createGeoMapper(file.pins),
  };
}

function clampPct(v: number): number {
  return Math.min(98.5, Math.max(1.5, v));
}

/** Shared default model built from the bundled JSON. */
export const DEFAULT_MAP_MODEL: MapModel = buildMapModel(NIBIRU_PINS_FILE);
