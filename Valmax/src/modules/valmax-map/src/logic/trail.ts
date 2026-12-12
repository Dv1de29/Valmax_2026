import type { RevealCircle } from '../types';
import type { Point } from './geometry';

export interface TrailOptions {
  /** Fog radius of each trail point, in source-image pixels. */
  radius: number;
  /** Minimum distance between trail points, in source-image pixels. */
  spacing: number;
}

/** True when a trail point at (x, y) would add nothing: an earlier point is close, or a zone already covers it. */
function isCovered(x: number, y: number, radius: number, spacing: number, circles: RevealCircle[]): boolean {
  for (const c of circles) {
    if (Math.hypot(x - c.cx, y - c.cy) <= Math.max(spacing, c.r - radius)) return true;
  }
  return false;
}

/**
 * Bump-style trail: drops reveal circles every `spacing` px along the walked segment a→b, skipping spots that are
 * already uncovered, so walking back over known ground keeps the SVG mask small.
 * Returns `trail` itself when nothing was added.
 */
export function extendTrail(trail: RevealCircle[], zones: RevealCircle[], a: Point, b: Point, opts: TrailOptions): RevealCircle[] {
  const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / opts.spacing));
  let next = trail;
  for (let i = 1; i <= steps; i++) {
    const x = a.x + ((b.x - a.x) * i) / steps;
    const y = a.y + ((b.y - a.y) * i) / steps;
    if (isCovered(x, y, opts.radius, opts.spacing, next) || isCovered(x, y, opts.radius, opts.spacing, zones)) continue;
    if (next === trail) next = [...trail];
    next.push({ id: `trail:${next.length}`, cx: x, cy: y, r: opts.radius });
  }
  return next;
}
