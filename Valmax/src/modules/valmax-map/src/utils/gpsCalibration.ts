import { FESTIVAL_GROUNDS } from '../data/grounds';
import { closestPointOnPolygon, pointInPolygon, type Point } from '../logic/geometry';

/**
 * Real-world GPS ↔ festival map (2400×1500 render) calibration.
 *
 * Five surveyed ground control points (GCPs) tie lat/lng to ground-plane pixels. A least-squares 2D affine fit is
 * tried first; when its worst residual exceeds AFFINE_MAX_RESIDUAL_M (the illustrated layout is not perfectly to
 * scale) the mapper becomes a thin-plate spline (TPS) through the GCPs: every GCP maps exactly, and positions in
 * between bend smoothly. map → GPS is the exact inverse of the same mapping (Newton-refined).
 */

export interface LatLng {
  lat: number;
  lng: number;
}

export interface MapPercent {
  xPercent: number;
  yPercent: number;
}

export interface GroundControlPoint {
  name: string;
  lat: number;
  lng: number;
  /** Ground-plane position on the render, in px. */
  xPx: number;
  yPx: number;
}

/** Size (px) of the render the calibration was measured on. */
export const MAP_SIZE = { width: 2400, height: 1500 } as const;

/**
 * Pixel positions are on the ground plane (z = 0.15, grass top) of the render's orthographic camera, fitted on
 * nibiru_pins.json world → px (0.04 px RMS), so marker heights don't skew them:
 * - North / East entrance, Lidl: the `world` positions of pins acces_N, acces_E, P_E (Magazin Lidl).
 * - SW corner: fence vertex (135, 640) of FEST in nibiru_build.py; roundabout: X-path park hub P(548, 387).
 */
const NORTH_ENTRANCE_GCP: GroundControlPoint = { name: 'North Entrance (NW, railway side)', lat: 43.9668347, lng: 28.6411579, xPx: 86.5, yPx: 593.3 };
const CENTER_GCP: GroundControlPoint = { name: 'Central X-plaza roundabout', lat: 43.9641851, lng: 28.6435474, xPx: 1161.6, yPx: 637.1 };

export const GROUND_CONTROL_POINTS: readonly GroundControlPoint[] = [
  NORTH_ENTRANCE_GCP,
  { name: 'Lidl roof centre (NE)', lat: 43.9643928, lng: 28.6467993, xPx: 1616.9, yPx: 193.0 },
  { name: 'East Entrance (SE, Str. Emil Costinescu)', lat: 43.9617452, lng: 28.6455836, xPx: 1932.4, yPx: 710.3 },
  { name: 'SW perimeter corner (railway, below Big Top)', lat: 43.963824, lng: 28.6393488, xPx: 684.7, yPx: 1247.1 },
  CENTER_GCP,
];

/** Where "Anchor GPS here" puts the player. */
export const NORTH_ENTRANCE: LatLng = { lat: NORTH_ENTRANCE_GCP.lat, lng: NORTH_ENTRANCE_GCP.lng };
/** Middle of the grounds; fixes far from it are off-site without evaluating the mapper. */
export const FESTIVAL_CENTER: LatLng = { lat: CENTER_GCP.lat, lng: CENTER_GCP.lng };

/** Above this worst-case affine residual (m) the mapper switches to a thin-plate spline. */
export const AFFINE_MAX_RESIDUAL_M = 18;

const EARTH_RADIUS_M = 6_371_008.8;
const RAD = Math.PI / 180;

// ---------------------------------------------------------------- local metric frame (metres east / north)
const ORIGIN: LatLng = {
  lat: GROUND_CONTROL_POINTS.reduce((s, g) => s + g.lat, 0) / GROUND_CONTROL_POINTS.length,
  lng: GROUND_CONTROL_POINTS.reduce((s, g) => s + g.lng, 0) / GROUND_CONTROL_POINTS.length,
};
const PHI = ORIGIN.lat * RAD;
const M_PER_DEG_LAT = 111_132.92 - 559.82 * Math.cos(2 * PHI) + 1.175 * Math.cos(4 * PHI);
const M_PER_DEG_LNG = 111_412.84 * Math.cos(PHI) - 93.5 * Math.cos(3 * PHI);

function toLocal(lat: number, lng: number): Point {
  return { x: (lng - ORIGIN.lng) * M_PER_DEG_LNG, y: (lat - ORIGIN.lat) * M_PER_DEG_LAT };
}

function fromLocal(p: Point): LatLng {
  return { lat: ORIGIN.lat + p.y / M_PER_DEG_LAT, lng: ORIGIN.lng + p.x / M_PER_DEG_LNG };
}

// ---------------------------------------------------------------- fitting
type Mapping = (p: Point) => Point;

/** Solves a·X = b for X (b has 2 columns) by Gaussian elimination with partial pivoting. */
function solve(a: number[][], b: number[][]): number[][] {
  const n = a.length;
  const m = a.map((row, i) => [...row, ...b[i]]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(m[r][col]) > Math.abs(m[piv][col])) piv = r;
    [m[col], m[piv]] = [m[piv], m[col]];
    if (Math.abs(m[col][col]) < 1e-12) throw new Error('gpsCalibration: singular system (check the GCPs)');
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = m[r][col] / m[col][col];
      for (let c = col; c < m[r].length; c++) m[r][c] -= f * m[col][c];
    }
  }
  return m.map((row, i) => row.slice(n).map((v) => v / m[i][i]));
}

interface Affine {
  map: Mapping;
  inverse: Mapping;
}

function fitAffine(src: Point[], dst: Point[]): Affine {
  const ata = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  const atb = [
    [0, 0],
    [0, 0],
    [0, 0],
  ];
  src.forEach((s, k) => {
    const row = [s.x, s.y, 1];
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) ata[i][j] += row[i] * row[j];
      atb[i][0] += row[i] * dst[k].x;
      atb[i][1] += row[i] * dst[k].y;
    }
  });
  const [[a, d], [b, e], [c, f]] = solve(ata, atb);
  const det = a * e - b * d;
  return {
    map: (p) => ({ x: a * p.x + b * p.y + c, y: d * p.x + e * p.y + f }),
    inverse: (p) => {
      const u = p.x - c;
      const v = p.y - f;
      return { x: (e * u - b * v) / det, y: (a * v - d * u) / det };
    },
  };
}

/** TPS kernel U(r) = r² log r² (the factor 2 vs r² log r is absorbed by the weights). */
function kernel(dx: number, dy: number): number {
  const r2 = dx * dx + dy * dy;
  return r2 === 0 ? 0 : r2 * Math.log(r2);
}

/** Thin-plate spline through every src → dst pair. Inputs are scaled to ~unit size for a well-conditioned solve. */
function fitTps(src: Point[], dst: Point[], scale: number): Mapping {
  const n = src.length;
  const s = src.map((p) => ({ x: p.x * scale, y: p.y * scale }));
  const l: number[][] = [];
  for (let i = 0; i < n + 3; i++) l.push(new Array<number>(n + 3).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) l[i][j] = kernel(s[i].x - s[j].x, s[i].y - s[j].y);
    l[i][n] = l[n][i] = 1;
    l[i][n + 1] = l[n + 1][i] = s[i].x;
    l[i][n + 2] = l[n + 2][i] = s[i].y;
  }
  const rhs = [...dst.map((p) => [p.x, p.y]), [0, 0], [0, 0], [0, 0]];
  const coef = solve(l, rhs);
  return (p) => {
    const x = p.x * scale;
    const y = p.y * scale;
    let ox = coef[n][0] + coef[n + 1][0] * x + coef[n + 2][0] * y;
    let oy = coef[n][1] + coef[n + 1][1] * x + coef[n + 2][1] * y;
    for (let i = 0; i < n; i++) {
      const u = kernel(x - s[i].x, y - s[i].y);
      ox += coef[i][0] * u;
      oy += coef[i][1] * u;
    }
    return { x: ox, y: oy };
  };
}

const gcpLocal = GROUND_CONTROL_POINTS.map((g) => toLocal(g.lat, g.lng));
const gcpPx = GROUND_CONTROL_POINTS.map((g) => ({ x: g.xPx, y: g.yPx }));
const affine = fitAffine(gcpLocal, gcpPx);

/** Affine residual of each GCP in metres: its surveyed position vs. where the affine puts its map pixel. */
const affineResidualsM = gcpLocal.map((p, i) => {
  const at = affine.inverse(gcpPx[i]);
  return Math.hypot(p.x - at.x, p.y - at.y);
});
const useTps = Math.max(...affineResidualsM) > AFFINE_MAX_RESIDUAL_M;

/** Metres and px are both ~10³ across the site: scale to ~unit magnitude for the TPS solve. */
const forward: Mapping = useTps ? fitTps(gcpLocal, gcpPx, 1 / 1000) : affine.map;
const inverseGuess: Mapping = useTps ? fitTps(gcpPx, gcpLocal, 1 / 1000) : affine.inverse;

/** Exact inverse of `forward`: Newton steps (finite-difference Jacobian) from the inverse fit's guess. */
function inverse(px: Point): Point {
  if (!useTps) return affine.inverse(px);
  let p = inverseGuess(px);
  const h = 0.5; // metres
  for (let k = 0; k < 3; k++) {
    const f = forward(p);
    const fx = forward({ x: p.x + h, y: p.y });
    const fy = forward({ x: p.x, y: p.y + h });
    const j11 = (fx.x - f.x) / h;
    const j21 = (fx.y - f.y) / h;
    const j12 = (fy.x - f.x) / h;
    const j22 = (fy.y - f.y) / h;
    const det = j11 * j22 - j12 * j21;
    if (Math.abs(det) < 1e-12) break;
    const rx = px.x - f.x;
    const ry = px.y - f.y;
    p = { x: p.x + (j22 * rx - j12 * ry) / det, y: p.y + (j11 * ry - j21 * rx) / det };
  }
  return p;
}

export const CALIBRATION = {
  model: useTps ? ('tps' as const) : ('affine' as const),
  affineResidualsM,
};

// ---------------------------------------------------------------- public API
/** GPS → source-image pixels. */
export function gpsToPx(lat: number, lng: number): Point {
  return forward(toLocal(lat, lng));
}

/** Source-image pixels → GPS. */
export function pxToGps(p: Point): LatLng {
  return fromLocal(inverse(p));
}

export function gpsToMap(lat: number, lng: number): MapPercent {
  const p = gpsToPx(lat, lng);
  return { xPercent: (100 * p.x) / MAP_SIZE.width, yPercent: (100 * p.y) / MAP_SIZE.height };
}

export function mapToGps(xPercent: number, yPercent: number): LatLng {
  return pxToGps({ x: (xPercent / 100) * MAP_SIZE.width, y: (yPercent / 100) * MAP_SIZE.height });
}

const BEARING_STEP_M = 5;

export function bearingToMapAngle(p: Point, bearingDeg: number): number {
  const origin = inverse(p);
  const r = bearingDeg * RAD;
  const a = forward(origin);
  const b = forward({ x: origin.x + BEARING_STEP_M * Math.sin(r), y: origin.y + BEARING_STEP_M * Math.cos(r) });
  return Math.atan2(b.y - a.y, b.x - a.x) / RAD + 90;
}

/** Great-circle (haversine) distance in metres. */
export function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = (lat2 - lat1) * RAD;
  const dLng = (lng2 - lng1) * RAD;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Real-world distance in metres between two source-image points. */
export function metersBetweenPx(a: Point, b: Point): number {
  const p = pxToGps(a);
  const q = pxToGps(b);
  return distanceMeters(p.lat, p.lng, q.lat, q.lng);
}

/** Ray-casting test against the festival fence polygon (not a bounding box: sea and streets are outside). */
export function isInsideFestivalBounds(xPercent: number, yPercent: number): boolean {
  return pointInPolygon((xPercent / 100) * MAP_SIZE.width, (yPercent / 100) * MAP_SIZE.height, FESTIVAL_GROUNDS);
}

/** 0 inside the fence, otherwise the real-world distance (m) from the source-image point to the fence. */
export function metersOutsideFestival(p: Point): number {
  if (pointInPolygon(p.x, p.y, FESTIVAL_GROUNDS)) return 0;
  return metersBetweenPx(p, closestPointOnPolygon(p.x, p.y, FESTIVAL_GROUNDS));
}
