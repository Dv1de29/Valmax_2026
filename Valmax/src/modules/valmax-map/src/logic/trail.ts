import type { Polygon } from '../data/grounds';
import type { RevealCircle } from '../types';
import { pointInPolygon, type Point } from './geometry';

export interface TrailOptions {
  /** Fog radius of each trail point, in source-image pixels. */
  radius: number;
  /** Minimum distance between trail points, in source-image pixels. */
  spacing: number;
  /** Trail points are only dropped inside the festival fence. */
  grounds: Polygon;
}

/** True when a trail point at (x, y) would add nothing: an earlier point is close, or a zone already covers it. */
function isCovered(x: number, y: number, radius: number, spacing: number, circles: RevealCircle[]): boolean {
  for (const c of circles) {
    if (Math.hypot(x - c.cx, y - c.cy) < Math.max(spacing, c.r - radius)) return true;
  }
  return false;
}

export function trailCircle(index: number, x: number, y: number, radius: number): RevealCircle {
  return { id: `trail:${index}`, cx: x, cy: y, r: radius };
}

/** The walked segment is sampled this finely (× spacing), so points land ~`spacing` apart. */
const SAMPLE = 0.25;

/**
 * Bump-style trail: walking along a→b drops a reveal circle once the player is `spacing` px from every earlier
 * point, inside the festival fence only, skipping spots that are already uncovered (so walking back over known
 * ground keeps the SVG mask small). Returns `trail` itself when nothing was added.
 */
export function extendTrail(trail: RevealCircle[], zones: RevealCircle[], a: Point, b: Point, opts: TrailOptions): RevealCircle[] {
  const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (opts.spacing * SAMPLE)));
  let next = trail;
  for (let i = 1; i <= steps; i++) {
    const x = a.x + ((b.x - a.x) * i) / steps;
    const y = a.y + ((b.y - a.y) * i) / steps;
    if (!pointInPolygon(x, y, opts.grounds)) continue;
    if (isCovered(x, y, opts.radius, opts.spacing, next) || isCovered(x, y, opts.radius, opts.spacing, zones)) continue;
    if (next === trail) next = [...trail];
    next.push(trailCircle(next.length, x, y, opts.radius));
  }
  return next;
}
