import type { ConciergeContext, ConciergeStop } from '../services/aiTypes';
import { formatRating } from '../utils/restaurantFormat';

export function contextStops(context: ConciergeContext): Map<string, ConciergeStop> {
  const stops = new Map<string, ConciergeStop>();
  context.restaurants.forEach((r) =>
    stops.set(r.id, { id: r.id, type: 'restaurant', name: r.name, subtitle: `${formatRating(r.rating)}★ · ${r.walkMin} min`, x: r.x, y: r.y }),
  );
  context.activeDrops.forEach((d) =>
    stops.set(d.id, { id: d.id, type: 'drop', name: `Pachet ascuns · ${d.name}`, subtitle: `+${d.rewardXp} XP · ${d.walkMin} min`, x: d.x, y: d.y }),
  );
  context.openQuests.forEach((q) => stops.set(q.id, { id: q.id, type: 'quest', name: q.name, subtitle: `+${q.xp} XP · ${q.place}`, x: q.x, y: q.y }));
  context.lineup.forEach((s) => stops.set(s.id, { id: s.id, type: 'landmark', name: s.stage, subtitle: `${s.artist} · ${s.startsAt}`, x: s.x, y: s.y }));
  return stops;
}

export function resolveStops(raw: unknown, context: ConciergeContext): ConciergeStop[] {
  const lookup = contextStops(context);
  const seen = new Set<string>();
  const stops: ConciergeStop[] = [];
  for (const entry of Array.isArray(raw) ? raw : []) {
    if (typeof entry !== 'object' || entry === null) continue;
    const candidate = entry as Record<string, unknown>;
    const id = typeof candidate.id === 'string' ? candidate.id : '';
    const base = lookup.get(id);
    if (!base || seen.has(id)) continue;
    seen.add(id);
    const subtitle = typeof candidate.subtitle === 'string' && candidate.subtitle.trim() ? candidate.subtitle.trim().slice(0, 60) : base.subtitle;
    stops.push({ ...base, subtitle });
  }
  return stops.slice(0, 3);
}
