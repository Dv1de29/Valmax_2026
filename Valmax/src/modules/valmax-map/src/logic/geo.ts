import { GEO_REFERENCE } from '../config';
import type { GeoPoint, NibiruPinRaw } from '../types';
import type { Point } from './geometry';

export type GeoReference = typeof GEO_REFERENCE;

/** GPS ↔ map conversions, built from the pins' scene positions and the site calibration. */
export interface GeoMapper {
  /** Map a GPS fix to source-image pixels (may fall outside the image when off-site). */
  toImage: (p: GeoPoint) => Point;
  /** Ground distance in metres between two source-image points. */
  metersBetween: (a: Point, b: Point) => number;
}

const METERS_PER_DEG_LAT = 110_574;
const METERS_PER_DEG_LNG_EQUATOR = 111_320;

/** Solves the 3×3 system m·v = r (Cramer's rule). */
function solve3(m: number[][], r: number[]): number[] | null {
  const det = (a: number[][]) =>
    a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) -
    a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) +
    a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]);
  const d = det(m);
  if (Math.abs(d) < 1e-9) return null;
  return [0, 1, 2].map((col) => det(m.map((row, i) => row.map((v, j) => (j === col ? r[i] : v)))) / d);
}

/**
 * The map is an orthographic render of the scene's ground plane, so scene (x, y) → image px is affine.
 * It is fitted (least squares) on every pin that carries a `world` position.
 */
export function createGeoMapper(pins: NibiruPinRaw[], ref: GeoReference = GEO_REFERENCE): GeoMapper | null {
  const pts = pins.flatMap((p) => (p.world && Number.isFinite(p.xPx) && Number.isFinite(p.yPx) ? [{ world: p.world, x: p.xPx, y: p.yPx }] : []));
  if (pts.length < 3) return null;
  const ata = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  const atx = [0, 0, 0];
  const aty = [0, 0, 0];
  for (const p of pts) {
    const row = [p.world.x, p.world.y, 1];
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) ata[i][j] += row[i] * row[j];
      atx[i] += row[i] * p.x;
      aty[i] += row[i] * p.y;
    }
  }
  const fx = solve3(ata, atx);
  const fy = solve3(ata, aty);
  if (!fx || !fy) return null;
  const [a, b, c] = fx;
  const [d, e, f] = fy;
  const det = a * e - b * d;
  if (Math.abs(det) < 1e-9) return null;

  const toWorld = (p: Point): Point => {
    const u = p.x - c;
    const v = p.y - f;
    return { x: (e * u - b * v) / det, y: (a * v - d * u) / det };
  };

  const bearing = (ref.northBearingDeg * Math.PI) / 180;
  const metersPerDegLng = METERS_PER_DEG_LNG_EQUATOR * Math.cos((ref.originLatitude * Math.PI) / 180);

  return {
    toImage: ({ latitude, longitude }) => {
      const east = (longitude - ref.originLongitude) * metersPerDegLng;
      const north = (latitude - ref.originLatitude) * METERS_PER_DEG_LAT;
      // rotate into the scene axes (+y at `bearing`), then metres → scene units → image px
      const wx = (east * Math.cos(bearing) - north * Math.sin(bearing)) / ref.metersPerUnit;
      const wy = (east * Math.sin(bearing) + north * Math.cos(bearing)) / ref.metersPerUnit;
      return { x: a * wx + b * wy + c, y: d * wx + e * wy + f };
    },
    metersBetween: (p, q) => {
      const wp = toWorld(p);
      const wq = toWorld(q);
      return Math.hypot(wp.x - wq.x, wp.y - wq.y) * ref.metersPerUnit;
    },
  };
}
