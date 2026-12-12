import { dropRevealRadiusPx, pinCircle, type MapModel } from '../data/pins';
import type { MapPin, RevealCircle, SecretDropDto } from '../types';
import { isPointRevealed } from './discovery';
import type { Point } from './geometry';

/** Fog holes: every explicitly unlocked pin (with its tier radius) + every collected Hidden Package. */
export function revealCirclesFor(model: MapModel, unlockedPinIds: Iterable<string>, drops: SecretDropDto[]): RevealCircle[] {
  const out: RevealCircle[] = [];
  for (const id of unlockedPinIds) {
    const pin = model.pinById[id];
    if (pin) out.push(pinCircle(pin));
  }
  const r = dropRevealRadiusPx(model);
  for (const d of drops) {
    if (d.status !== 'COLLECTED') continue;
    out.push({ id: `drop:${d.id}`, cx: (d.xPercent / 100) * model.width, cy: (d.yPercent / 100) * model.height, r });
  }
  return out;
}

/** A pin is discovered when its own zone is unlocked or it sits inside any revealed area. */
export function discoveredPinIdsFor(model: MapModel, unlocked: Set<string>, revealed: RevealCircle[]): Set<string> {
  const out = new Set<string>();
  for (const p of model.pins) {
    if (unlocked.has(p.id) || isPointRevealed(p.groundX, p.groundY, revealed)) out.add(p.id);
  }
  return out;
}

export function isPercentPointRevealed(model: MapModel, xPercent: number, yPercent: number, revealed: RevealCircle[]): boolean {
  return isPointRevealed((xPercent / 100) * model.width, (yPercent / 100) * model.height, revealed);
}

/** Demo auto-walk target: the nearest primary zone that is still fogged, else the nearest one not unlocked yet. */
export function pickNextZone(model: MapModel, from: Point, unlocked: Set<string>, discovered: Set<string>): MapPin | null {
  const locked = model.pins.filter((p) => p.tier === 'primary' && !unlocked.has(p.id));
  const nearest = (cands: MapPin[]) =>
    cands.reduce<MapPin | null>(
      (best, p) => (!best || Math.hypot(p.groundX - from.x, p.groundY - from.y) < Math.hypot(best.groundX - from.x, best.groundY - from.y) ? p : best),
      null,
    );
  return nearest(locked.filter((p) => !discovered.has(p.id))) ?? nearest(locked);
}
