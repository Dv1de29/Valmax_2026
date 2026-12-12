import type { SquadMultiplierTierApi } from '@/services/api/api.types';

/** The tier a squad of `memberCount` gets: the highest one it reaches, or `null` below the first. */
export function activeTier(tiers: SquadMultiplierTierApi[], memberCount: number): SquadMultiplierTierApi | null {
  return tiers.reduce<SquadMultiplierTierApi | null>(
    (best, tier) => (memberCount >= tier.minMembers && (!best || tier.minMembers > best.minMembers) ? tier : best),
    null,
  );
}

/** `1.5` → `"x1.5"`, `1` → `"x1.0"`. */
export function formatMultiplier(multiplier: number): string {
  return `x${Number.isInteger(multiplier) ? multiplier.toFixed(1) : String(multiplier)}`;
}
