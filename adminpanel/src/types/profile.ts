/** Matches com.example.backend.user.UserRole */
export const PROFILE_ROLES = ['USER', 'ORGANIZATION_MEMBER', 'ADMIN'] as const;
export type ProfileRole = (typeof PROFILE_ROLES)[number];

export const PROFILE_ROLE_LABELS: Record<ProfileRole, string> = {
  USER: 'Festival-goer',
  ORGANIZATION_MEMBER: 'Org / Staff',
  ADMIN: 'Admin',
};

/** Matches com.example.backend.user.ProfileArchetype */
export const PROFILE_ARCHETYPES = [
  'ROOKIE',
  'NIGHT_SCOUT',
  'DROP_HUNTER',
  'SQUAD_CAPTAIN',
  'ROCKSTAR',
  'PARTY_SOUL',
  'MAINSTAGE_LEGEND',
] as const;
export type ProfileArchetype = (typeof PROFILE_ARCHETYPES)[number];

export const PROFILE_ARCHETYPE_LABELS: Record<ProfileArchetype, string> = {
  ROOKIE: 'Rookie',
  NIGHT_SCOUT: 'NightScout',
  DROP_HUNTER: 'DropHunter',
  SQUAD_CAPTAIN: 'SquadCaptain',
  ROCKSTAR: 'Rockstar',
  PARTY_SOUL: 'PartySoul',
  MAINSTAGE_LEGEND: 'MainstageLegend',
};

/** Matches com.example.backend.user.Wristband */
export type WristbandTier = 'ROOKIE' | 'MAINSTAGE' | 'LEGEND';

/** Matches com.example.backend.user.User constants & PlayerLevels */
export const STARTING_COINS = 1000;
export const MAX_HYPE = 5;
export const XP_PER_LEVEL = 500;
export const MAINSTAGE_FROM_LEVEL = 5;
export const LEGEND_FROM_LEVEL = 15;

export function computeLevelAndWristband(xp: number): { level: number; wristband: WristbandTier } {
  const safeXp = Number.isFinite(xp) && xp >= 0 ? Math.floor(xp) : 0;
  const level = Math.floor(safeXp / XP_PER_LEVEL) + 1;
  const wristband: WristbandTier =
    level >= LEGEND_FROM_LEVEL ? 'LEGEND' : level >= MAINSTAGE_FROM_LEVEL ? 'MAINSTAGE' : 'ROOKIE';
  return { level, wristband };
}

/** Matches com.example.backend.user.dto.AdminProfileResponse */
export interface ProfileRecord {
  id: string;
  email: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  role: ProfileRole;
  profileType: ProfileArchetype;
  xp: number;
  level: number;
  wristband: WristbandTier;
  coins: number;
  hypeLevel: number;
  organizationId: string | null;
  organizationName: string | null;
  sponsorOrganization: boolean;
  createdAt: string;
}
