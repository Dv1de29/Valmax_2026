import type { ImageSource } from 'expo-image';

import type { PlayerProgressApiResponse } from '@/services/api/api.types';

export type ProfileArchetypeId =
  | 'ROOKIE'
  | 'ROCKSTAR'
  | 'SQUAD_CAPTAIN'
  | 'PARTY_SOUL'
  | 'MAINSTAGE_LEGEND'
  | 'NIGHT_SCOUT'
  | 'DROP_HUNTER';

export interface ProfileArchetype {
  id: ProfileArchetypeId;
  label: string;
  tagline: string;
  /** Clear instructions on how to earn this archetype. */
  requirement: string;
}

export const PROFILE_ARCHETYPES: Record<ProfileArchetypeId, ProfileArchetype> = {
  ROOKIE: {
    id: 'ROOKIE',
    label: 'Rookie',
    tagline: 'Fresh on the grounds',
    requirement: 'Starting archetype for every new festival-goer on Level 1.',
  },
  NIGHT_SCOUT: {
    id: 'NIGHT_SCOUT',
    label: 'NightScout',
    tagline: 'Mapping every stage',
    requirement: 'Explore and unlock festival spots on the Nibiru map (10%+ unlocked).',
  },
  DROP_HUNTER: {
    id: 'DROP_HUNTER',
    label: 'DropHunter',
    tagline: 'Chasing coins & vouchers',
    requirement: 'Win wheel spins, buy shop drops, or earn 200+ extra coins above your starter balance.',
  },
  SQUAD_CAPTAIN: {
    id: 'SQUAD_CAPTAIN',
    label: 'SquadCaptain',
    tagline: 'Leading the crew',
    requirement: 'Create or join a squad with 2 or more friends (bigger squads score higher).',
  },
  ROCKSTAR: {
    id: 'ROCKSTAR',
    label: 'Rockstar',
    tagline: 'Front row for every set',
    requirement: 'Save your favorite artist sets in the Festival Lineup and keep leveling up.',
  },
  PARTY_SOUL: {
    id: 'PARTY_SOUL',
    label: 'PartySoul',
    tagline: 'Non-stop festival hype',
    requirement: 'Build your Hype stars by staying active across festival tasks and events.',
  },
  MAINSTAGE_LEGEND: {
    id: 'MAINSTAGE_LEGEND',
    label: 'MainstageLegend',
    tagline: 'Icon of Nibiru',
    requirement: 'Reach Level 10 or unlock the Legend wristband tier.',
  },
};

/** Display order on the Archetypes showcase screen. */
export const ARCHETYPE_ORDER: readonly ProfileArchetypeId[] = [
  'ROOKIE',
  'NIGHT_SCOUT',
  'DROP_HUNTER',
  'SQUAD_CAPTAIN',
  'ROCKSTAR',
  'PARTY_SOUL',
  'MAINSTAGE_LEGEND',
];

/** 192x192 JPEG archetype portraits (~8-12 KB each), decoded once and GPU-cached by expo-image. */
export const ARCHETYPE_AVATARS: Record<ProfileArchetypeId, ImageSource> = {
  ROOKIE: require('../../../../assets/images/avatars/rookie.jpg'),
  NIGHT_SCOUT: require('../../../../assets/images/avatars/night-scout.jpg'),
  DROP_HUNTER: require('../../../../assets/images/avatars/drop-hunter.jpg'),
  SQUAD_CAPTAIN: require('../../../../assets/images/avatars/squad-captain.jpg'),
  ROCKSTAR: require('../../../../assets/images/avatars/rockstar.jpg'),
  PARTY_SOUL: require('../../../../assets/images/avatars/party-soul.jpg'),
  MAINSTAGE_LEGEND: require('../../../../assets/images/avatars/mainstage-legend.jpg'),
};

export interface ProfileArchetypeInput {
  progress: PlayerProgressApiResponse;
  discoveryPercent: number | null;
  squadSize: number;
  savedSets: number;
  activePrizes: number;
}

export interface ArchetypeMetricProgress {
  /** Short live status string, e.g. "24% map unlocked" or "Level 4 / 10". */
  status: string;
  /** 0..1 fill for a compact progress bar. */
  fraction: number;
}

const STARTING_COINS = 1000;

const clamp = (value: number, min = 0, max = 100) => Math.min(max, Math.max(min, value));

/** Live progress toward each archetype, shown on the Archetypes screen. */
export function getArchetypeProgress(
  id: ProfileArchetypeId,
  input: ProfileArchetypeInput,
): ArchetypeMetricProgress {
  const { progress } = input;
  const level = Math.max(0, progress.level ?? 0);
  const earnedCoins = Math.max(0, (progress.coins ?? 0) - STARTING_COINS);
  const hype = Math.max(0, progress.hypeLevel ?? 0);
  const maxHype = Math.max(1, progress.maxHype ?? 5);
  const discovery =
    input.discoveryPercent !== null && Number.isFinite(input.discoveryPercent)
      ? Math.round(clamp(input.discoveryPercent))
      : 0;
  const squadSize = Math.max(0, input.squadSize ?? 0);
  const savedSets = Math.max(0, input.savedSets ?? 0);
  const prizes = Math.max(0, input.activePrizes ?? 0);

  switch (id) {
    case 'ROOKIE':
      return { status: 'Unlocked from day one', fraction: 1 };
    case 'NIGHT_SCOUT':
      return {
        status: `${discovery}% map discovered`,
        fraction: Math.min(1, discovery / 75),
      };
    case 'DROP_HUNTER': {
      const score = prizes * 28 + Math.min(35, Math.floor(earnedCoins / 40));
      return {
        status: `${prizes} ${prizes === 1 ? 'prize' : 'prizes'} · +${earnedCoins.toLocaleString()} coins earned`,
        fraction: Math.min(1, score / 100),
      };
    }
    case 'SQUAD_CAPTAIN':
      return {
        status: squadSize >= 2 ? `${squadSize} members in your squad` : 'Not in a 2+ squad yet',
        fraction: Math.min(1, squadSize / 5),
      };
    case 'ROCKSTAR':
      return {
        status: `${savedSets} ${savedSets === 1 ? 'set' : 'sets'} saved · Level ${level}`,
        fraction: Math.min(1, (savedSets * 22 + level * 4) / 100),
      };
    case 'PARTY_SOUL':
      return {
        status: `${hype}/${maxHype} Hype stars`,
        fraction: Math.min(1, hype / maxHype),
      };
    case 'MAINSTAGE_LEGEND':
      return {
        status: progress.wristband === 'LEGEND' ? 'Legend wristband unlocked' : `Level ${level} / 10`,
        fraction: progress.wristband === 'LEGEND' ? 1 : Math.min(1, level / 10),
      };
  }
}

/**
 * Deterministic 7-profile allocator using tier gates + weighted playstyle scoring (0..100).
 * Prefers the backend-persisted `progress.profileType` (which also accounts for redeemed prizes
 * and hysteresis), falling back to local computation if absent.
 */
export function resolveProfileArchetype(input: ProfileArchetypeInput): ProfileArchetype {
  const { progress } = input;
  if (progress.profileType && progress.profileType in PROFILE_ARCHETYPES) {
    return PROFILE_ARCHETYPES[progress.profileType];
  }

  const level = Math.max(0, progress.level ?? 0);
  const xp = Math.max(0, progress.xp ?? 0);
  const earnedCoins = Math.max(0, (progress.coins ?? 0) - STARTING_COINS);
  const hype = Math.max(0, progress.hypeLevel ?? 0);
  const maxHype = Math.max(0, progress.maxHype ?? 0);
  const discovery =
    input.discoveryPercent !== null && Number.isFinite(input.discoveryPercent)
      ? clamp(input.discoveryPercent)
      : 0;
  const squadSize = Math.max(0, input.squadSize ?? 0);
  const savedSets = Math.max(0, input.savedSets ?? 0);
  const activePrizes = Math.max(0, input.activePrizes ?? 0);

  // 1. Top veteran gate
  if (progress.wristband === 'LEGEND' || level >= 10) {
    return PROFILE_ARCHETYPES.MAINSTAGE_LEGEND;
  }

  // 2. Starter gate (prevents welcome coins alone from skipping Rookie)
  const isStarter =
    level <= 1 &&
    xp < 150 &&
    hype === 0 &&
    discovery < 15 &&
    savedSets === 0 &&
    squadSize <= 1 &&
    activePrizes === 0 &&
    earnedCoins < 200;

  if (isStarter) {
    return PROFILE_ARCHETYPES.ROOKIE;
  }

  // 3. Weighted playstyle scores (ordered by deterministic tie-break priority)
  const hypeScore = maxHype > 0 ? clamp((hype / maxHype) * 100) : 0;
  const scoutScore = discovery >= 10 ? clamp(discovery * 1.3) : 0;
  const squadScore = squadSize >= 2 ? clamp(squadSize * 22) : 0;
  const rockstarScore = savedSets > 0 ? clamp(savedSets * 22 + level * 4) : 0;
  const dropScore =
    activePrizes > 0 || earnedCoins >= 200
      ? clamp(activePrizes * 28 + Math.min(35, Math.floor(earnedCoins / 40)))
      : 0;

  const candidates: Array<{ id: ProfileArchetypeId; score: number }> = [
    { id: 'ROCKSTAR', score: rockstarScore },
    { id: 'SQUAD_CAPTAIN', score: squadScore },
    { id: 'NIGHT_SCOUT', score: scoutScore },
    { id: 'DROP_HUNTER', score: dropScore },
    { id: 'PARTY_SOUL', score: hypeScore },
  ];

  let best = candidates[0];
  for (let i = 1; i < candidates.length; i += 1) {
    if (candidates[i].score > best.score) {
      best = candidates[i];
    }
  }

  // Fallback when all playstyle scores are 0 (e.g. XP-only leveling)
  if (best.score === 0) {
    return level <= 2 ? PROFILE_ARCHETYPES.ROOKIE : PROFILE_ARCHETYPES.PARTY_SOUL;
  }

  return PROFILE_ARCHETYPES[best.id];
}
