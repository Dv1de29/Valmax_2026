import { SPOT_FIT } from '../config';
import type { MapPin } from '../types';
import { metersBetweenPx } from '../utils/gpsCalibration';
import type { Point } from './geometry';

const ground = (p: MapPin): Point => ({ x: p.groundX, y: p.groundY });
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

/**
 * Minor (secondary) spots reveal and unlock around their own building only, so discovering one stall doesn't
 * uncover the stalls beside it:
 * - listed large structures use their measured footprint radius, and unlock when you reach its edge;
 * - every other spot shrinks its fog reveal and its auto-unlock proximity with the distance to its nearest venue
 *   (any tier), down to a floor that still uncovers the whole building.
 * Primary landmarks keep their district-size reveal.
 */
export function fitSpotFootprints(pins: MapPin[], footprintsPx: Record<string, number>): MapPin[] {
  return pins.map((pin) => {
    if (pin.tier === 'primary') return pin;
    const here = ground(pin);
    const footprint = footprintsPx[pin.id];
    if (footprint !== undefined) {
      const edgeM = metersBetweenPx(here, { x: here.x + footprint, y: here.y });
      return { ...pin, unlockRadiusPx: footprint, proximityM: Math.max(pin.proximityM, edgeM) };
    }
    let nearest: MapPin | null = null;
    let nearestPx = Infinity;
    for (const q of pins) {
      if (q === pin) continue;
      const d = Math.hypot(q.groundX - here.x, q.groundY - here.y);
      if (d < nearestPx) {
        nearestPx = d;
        nearest = q;
      }
    }
    if (!nearest) return pin;
    return {
      ...pin,
      unlockRadiusPx: clamp(nearestPx * SPOT_FIT.neighborShare, SPOT_FIT.minRevealPx, pin.unlockRadiusPx),
      proximityM: clamp(metersBetweenPx(here, ground(nearest)) * SPOT_FIT.proximityShare, SPOT_FIT.minProximityM, pin.proximityM),
    };
  });
}
