import type { HostLineupItem } from '../services/aiTypes';

const MINUTE = 60_000;
const SLOT_MS = 5 * MINUTE;

const SETS: Array<Omit<HostLineupItem, 'startsAt'> & { inMinutes: number }> = [
  { id: 'fool-standup', artist: 'Stand-up Night · The Fool Crew', genre: 'Stand-up', stage: 'The Fool', inMinutes: 25 },
  { id: 'arena-neon-tides', artist: 'Neon Tides', genre: 'Synthwave', stage: 'Nibiru Arena', inMinutes: 45 },
  { id: 'beraria-lowtide', artist: 'Lowtide Club (live)', genre: 'Deep House', stage: 'Berăria Nibiru', inMinutes: 80 },
  { id: 'arena-static-bloom', artist: 'Static Bloom', genre: 'Techno', stage: 'Nibiru Arena', inMinutes: 150 },
];

export function fallbackLineup(now: number): HostLineupItem[] {
  return SETS.map(({ inMinutes, ...set }) => ({ ...set, startsAt: new Date(Math.ceil((now + inMinutes * MINUTE) / SLOT_MS) * SLOT_MS).toISOString() }));
}
