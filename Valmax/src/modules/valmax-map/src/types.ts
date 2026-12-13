/**
 * Valmax map types.
 *
 * `NibiruPinsFile` / `NibiruPinRaw` mirror nibiru_pins.json exactly (exported by the Blender build).
 * Everything prefixed `Dto` is the JSON contract shared with the Spring Boot backend (see README).
 */

// ---------------------------------------------------------------- nibiru_pins.json (exact schema)
export type PinTier = 'primary' | 'secondary';

export interface NibiruWorldPoint {
  x: number;
  y: number;
  z: number;
}

export interface NibiruPinRaw {
  id: string;
  /** Official legend code (A–V, partner letters, stand numbers) or null. */
  code: string | null;
  /** Older exports used `zone`; current exports use `code`. Both are supported. */
  zone?: string | null;
  officialName: string;
  name: string;
  /** Official legend section, e.g. "LOCATII NIBIRU", "EXPERIENTE", "PARTENERI", "HARTA". */
  category: string;
  tier: PinTier | string;
  xPercent: number;
  yPercent: number;
  xPx: number;
  yPx: number;
  world?: NibiruWorldPoint;
}

export interface NibiruStandMarker {
  src3jpegPx?: number[];
  xPercent: number;
  yPercent: number;
  xPx: number;
  yPx: number;
  inFrame: boolean;
}

export interface NibiruStand {
  section: string;
  code: string;
  officialName: string;
  marker: NibiruStandMarker | null;
}

export interface NibiruLegendItem {
  code: string;
  officialName: string;
}

export interface NibiruPinsFile {
  image: string;
  variants?: string[];
  width: number;
  height: number;
  origin?: string;
  source?: string;
  camera?: { type: string; yawDeg: number; tiltDeg: number; orthoScale: number };
  pins: NibiruPinRaw[];
  stands?: NibiruStand[];
  legend?: Record<string, NibiruLegendItem[]>;
  flags?: string[];
  skippedOutOfFrame?: string[];
}

// ---------------------------------------------------------------- normalized map model
/** GATE = festival entrance, DISTRICT = primary hub (large zone), LOCAL = secondary spot (small radius). */
export type RadiusType = 'GATE' | 'DISTRICT' | 'LOCAL';

export interface MapPin {
  id: string;
  code: string | null;
  /** Official zone/legend code: `zone ?? code` from the JSON. */
  zone: string | null;
  name: string;
  officialName: string;
  category: string;
  tier: PinTier;
  xPercent: number;
  yPercent: number;
  /** Position in source-image pixels (e.g. 0..2400 × 0..1500). */
  xPx: number;
  yPx: number;
  radiusType: RadiusType;
  /** Unlock radius in source-image pixels. */
  unlockRadiusPx: number;
  /** Ground point under the marker (source-image px): markers float above the ground on the tilted render. */
  groundX: number;
  groundY: number;
  /** Walking this close (real-world metres) unlocks the zone automatically. */
  proximityM: number;
  /** XP awarded the first time this pin's zone is unlocked. */
  unlockXp: number;
}

export interface RevealCircle {
  id: string;
  /** Centre and radius in source-image pixels. */
  cx: number;
  cy: number;
  r: number;
}

export type MapVariant = 'night' | 'day';

export type MapVariantMode = 'auto' | MapVariant;

export interface MapDemoAction {
  key: string;
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
}

export interface MapDemoActionGroup {
  title: string;
  actions: MapDemoAction[];
}

/** 'ALL' | 'QUESTS' | 'DROPS' | any official category string from nibiru_pins.json. */
export type MapFilter = string;

// ---------------------------------------------------------------- backend contract (Spring Boot)
export type TaskStatus = 'AVAILABLE' | 'CLAIMED' | 'COMPLETED';
export type TaskType = 'CHECK_IN' | 'PHOTO' | 'TRY_STAND' | 'WATCH_SET' | 'PLAY' | 'VISIT' | 'SOCIAL';

export interface FestivalTaskDto {
  id: string;
  pinId: string;
  title: string;
  description: string;
  type: TaskType;
  xp: number;
  status: TaskStatus;
  /** With `onOpenTask` on the map: the task's one button (e.g. "SCAN QR"), in place of Claim / Complete. */
  actionLabel?: string;
}

export type DropStatus = 'ACTIVE' | 'COLLECTED' | 'EXPIRED';
export type DropReason = 'SEED' | 'BOTTLENECK' | 'ORGANIZER';

export interface SecretDropDto {
  id: string;
  label: string;
  /** Human area name shown while the building underneath stays hidden (e.g. "PLANET PARK"). */
  areaName: string;
  xPercent: number;
  yPercent: number;
  rewardXp: number;
  multiplier: number;
  perk: string | null;
  status: DropStatus;
  reason: DropReason;
  nearPinId: string | null;
  spawnedAt: string;
  expiresAt: string | null;
}

export interface MapStateDto {
  userId?: string | null;
  totalXp: number;
  unlockedPinIds: string[];
  tasks: FestivalTaskDto[];
  drops: SecretDropDto[];
  serverTime?: string;
}

/** GEOFENCE = real GPS fix inside the zone, DEMO = simulated walk (Walk Mode). */
export type VerificationMethod = 'GEOFENCE' | 'DEMO';

export interface GeoPoint {
  latitude: number;
  longitude: number;
  accuracyMeters?: number;
}

export interface VerificationProofDto {
  method: VerificationMethod;
  location?: GeoPoint;
}

export interface UnlockResponseDto {
  pinId: string;
  unlockedPinIds: string[];
  xpAwarded: number;
  totalXp: number;
}

export interface TaskActionResponseDto {
  task: FestivalTaskDto;
  xpAwarded: number;
  totalXp: number;
}

export interface SpawnDropRequestDto {
  reason: DropReason;
  /** Pin where the bottleneck is happening (e.g. "A" = Nibiru Arena). */
  sourcePinId?: string;
  rewardXp?: number;
  multiplier?: number;
  perk?: string;
}

export interface ClaimDropResponseDto {
  drop: SecretDropDto;
  xpAwarded: number;
  totalXp: number;
}

// ---------------------------------------------------------------- player location
/**
 * Where the player position comes from: simulated walking (Walk Mode, off-site, no GPS), the device GPS on site,
 * or the device GPS anchored to the North Entrance with scaled deltas ("Anchor GPS here").
 */
export type LocationSource = 'demo' | 'gps' | 'anchor';

export type GpsStatus = 'locating' | 'denied' | 'unavailable' | 'offsite' | 'onsite';

/** One player position, in source-image pixels, with the proof sent to the backend for automatic unlocks. */
export interface PlayerFix {
  x: number;
  y: number;
  proof: VerificationProofDto;
  /** Teleport (reset, GPS takeover): no trail is drawn from the previous position. */
  jump?: boolean;
}

// ---------------------------------------------------------------- UI events
export type BannerKind = 'ZONE' | 'DROP' | 'TASK' | 'SPAWN' | 'INFO' | 'ERROR';

export interface BannerItem {
  id: string;
  kind: BannerKind;
  title: string;
  subtitle: string;
  xp?: number;
}

export interface RippleItem {
  id: string;
  xPercent: number;
  yPercent: number;
  /** Radius in source-image pixels. */
  radiusPx: number;
  color: string;
}

export type SheetTarget = { kind: 'pin'; pinId: string } | { kind: 'drop'; dropId: string };

export type MapAchievement = { kind: 'zone'; pinId: string; nonce: number } | { kind: 'package'; dropId: string; nonce: number };
