import { DISCOVERY_CORE, DISCOVERY_GRID } from '../config';
import type { Polygon } from '../data/grounds';
import type { RevealCircle } from '../types';
import { pointInPolygon } from './geometry';

/**
 * Bump-style "% discovered": the map is sampled on a grid and only the cells inside the festival fence count, so
 * every one of them can be reached on foot. Discovered = grounds cells inside a revealed core (trail or zone).
 */
export interface DiscoveryDomain {
  width: number;
  height: number;
  cols: number;
  rows: number;
  inDomain: Uint8Array;
  domainCount: number;
}

function markCircles(
  mask: Uint8Array,
  width: number,
  height: number,
  cols: number,
  rows: number,
  circles: RevealCircle[],
  core: number,
): void {
  const cw = width / cols;
  const ch = height / rows;
  for (const c of circles) {
    const r = c.r * core;
    if (r <= 0) continue;
    const c0 = Math.max(0, Math.floor((c.cx - r) / cw));
    const c1 = Math.min(cols - 1, Math.floor((c.cx + r) / cw));
    const r0 = Math.max(0, Math.floor((c.cy - r) / ch));
    const r1 = Math.min(rows - 1, Math.floor((c.cy + r) / ch));
    const r2 = r * r;
    for (let j = r0; j <= r1; j++) {
      const y = (j + 0.5) * ch - c.cy;
      for (let i = c0; i <= c1; i++) {
        const x = (i + 0.5) * cw - c.cx;
        if (x * x + y * y <= r2) mask[j * cols + i] = 1;
      }
    }
  }
}

/** Grid cells whose centre lies inside the festival grounds. */
export function buildDiscoveryDomain(width: number, height: number, grounds: Polygon): DiscoveryDomain {
  const { cols, rows } = DISCOVERY_GRID;
  const cw = width / cols;
  const ch = height / rows;
  const inDomain = new Uint8Array(cols * rows);
  let domainCount = 0;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      if (pointInPolygon((i + 0.5) * cw, (j + 0.5) * ch, grounds)) {
        inDomain[j * cols + i] = 1;
        domainCount++;
      }
    }
  }
  return { width, height, cols, rows, inDomain, domainCount };
}

/** Percentage (0–100, one decimal) of the festival grounds covered by the revealed circles. */
export function computeDiscoveredPercent(
  domain: DiscoveryDomain,
  revealed: RevealCircle[],
  core: number = DISCOVERY_CORE,
): number {
  if (domain.domainCount === 0) return 0;
  const mask = new Uint8Array(domain.cols * domain.rows);
  markCircles(mask, domain.width, domain.height, domain.cols, domain.rows, revealed, core);
  let hit = 0;
  for (let k = 0; k < mask.length; k++) if (mask[k] && domain.inDomain[k]) hit++;
  return Math.round((1000 * hit) / domain.domainCount) / 10;
}

export function isPointRevealed(x: number, y: number, revealed: RevealCircle[], core: number = DISCOVERY_CORE): boolean {
  for (const c of revealed) {
    const dx = x - c.cx;
    const dy = y - c.cy;
    const r = c.r * core;
    if (dx * dx + dy * dy <= r * r) return true;
  }
  return false;
}
