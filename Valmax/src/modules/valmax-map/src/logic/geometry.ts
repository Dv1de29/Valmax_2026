import type { Polygon } from '../data/grounds';

export interface Point {
  x: number;
  y: number;
}

/** Even-odd ray casting. */
export function pointInPolygon(x: number, y: number, poly: Polygon): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Point of the segment a→b closest to (px, py). */
export function closestPointOnSegment(px: number, py: number, a: Point, b: Point): Point {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / len2));
  return { x: a.x + t * dx, y: a.y + t * dy };
}

/** Point of the polygon's outline closest to (px, py). */
export function closestPointOnPolygon(px: number, py: number, poly: Polygon): Point {
  let best: Point = { x: poly[0][0], y: poly[0][1] };
  let bestD = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const q = closestPointOnSegment(px, py, { x: poly[j][0], y: poly[j][1] }, { x: poly[i][0], y: poly[i][1] });
    const d = Math.hypot(q.x - px, q.y - py);
    if (d < bestD) {
      bestD = d;
      best = q;
    }
  }
  return best;
}
