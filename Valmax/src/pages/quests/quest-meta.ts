import type { Href } from 'expo-router';
import { Ear, type LucideIcon, PartyPopper, QrCode, Swords } from 'lucide-react-native';

import { ROUTES } from '@/navigation/routes';
import type { QuestApiResponse, QuestDifficultyApi, QuestTypeApi } from '@/services/api/api.types';

/** How each kind of quest is named and drawn on the board. */
export const KIND: Record<QuestTypeApi, { label: string; icon: LucideIcon }> = {
  'QR Code': { label: 'Scan', icon: QrCode },
  Activity: { label: 'Activity', icon: PartyPopper },
  'Pop Battle': { label: 'Battle', icon: Swords },
  'Hearing Check': { label: 'Hearing', icon: Ear },
};

export const DIFFICULTY: Record<QuestDifficultyApi, { label: string; level: 1 | 2 | 3 }> = {
  EASY: { label: 'Easy', level: 1 },
  MEDIUM: { label: 'Medium', level: 2 },
  HARD: { label: 'Hard', level: 3 },
};

/** What the player does next on a quest, or `null` when there's nothing to do (locked, done). */
export interface QuestAction {
  label: string;
  href: Href;
}

/** The quest's main button: scan it, start (or reopen) an activity, host a battle, or take a hearing test. */
export function primaryAction(quest: QuestApiResponse): QuestAction | null {
  if (quest.status === 'COMPLETED' || quest.status === 'LOCKED') return null;
  switch (quest.type) {
    case 'QR Code':
      return { label: quest.secret ? 'Found it? Scan' : 'Scan the code', href: ROUTES.taskScan };
    case 'Activity':
      return quest.status === 'IN_PROGRESS'
        ? { label: 'Show my QR', href: ROUTES.activity(quest.taskId) }
        : { label: 'Start quest', href: ROUTES.activity(quest.taskId) };
    case 'Pop Battle':
      return { label: 'Host a battle', href: ROUTES.popBattleHost(quest.taskId) };
    case 'Hearing Check':
      // In progress: the "before" test is done; the page says when the "after" one opens.
      return quest.status === 'IN_PROGRESS'
        ? { label: 'Continue', href: ROUTES.hearing(quest.taskId) }
        : { label: 'Take the "before" test', href: ROUTES.hearing(quest.taskId) };
  }
}

/** `2h 05m`, `12m 40s`, `0:45` for a number of seconds. */
export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  if (m > 0) return `${m}m ${String(s).padStart(2, '0')}s`;
  return `0:${String(s).padStart(2, '0')}`;
}

/** `~20 min`, or `null` when unknown. */
export function formatMinutes(minutes: number | null): string | null {
  if (minutes === null) return null;
  return minutes < 60 ? `~${minutes} min` : `~${Math.round(minutes / 60)} h`;
}

/** `Opens in 3h 20m` / `Back tomorrow`, for a locked quest. */
export function lockedLabel(quest: QuestApiResponse, nowMs: number): string {
  if (quest.lockReason === 'DAILY_LIMIT') return 'Back tomorrow';
  if (quest.startsAt) return `Opens in ${formatDuration(Math.max(0, Math.round((Date.parse(quest.startsAt) - nowMs) / 1000)))}`;
  return 'Locked';
}

/** Limited-time: has an end and isn't done yet. */
export const isLimited = (quest: QuestApiResponse) => quest.endsAt !== null && quest.status !== 'COMPLETED';

/** A secret quest still waiting to be found. */
export const isUndiscovered = (quest: QuestApiResponse) => quest.secret && quest.status !== 'COMPLETED';

export type QuestFilter = 'all' | 'scan' | 'activity' | 'sponsored';

export const FILTERS: { value: QuestFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'scan', label: 'Scan' },
  { value: 'activity', label: 'Activities' },
  { value: 'sponsored', label: 'Sponsored' },
];

export function matchesQuestFilter(quest: QuestApiResponse, filter: QuestFilter): boolean {
  switch (filter) {
    case 'all':
      return true;
    case 'scan':
      return quest.type === 'QR Code';
    case 'activity':
      return quest.type === 'Activity';
    case 'sponsored':
      return quest.sponsorName !== null;
  }
}

export type QuestSort = 'recommended' | 'xp' | 'quick';

/** Tapping the sort pill cycles through these. */
export const SORTS: { value: QuestSort; label: string }[] = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'xp', label: 'Most XP' },
  { value: 'quick', label: 'Quickest' },
];

/** Sorted copy; `recommended` keeps the server's order (what I can do first, locked after). */
export function sortQuests(quests: QuestApiResponse[], sort: QuestSort): QuestApiResponse[] {
  switch (sort) {
    case 'recommended':
      return quests;
    case 'xp':
      return [...quests].sort((a, b) => b.points - a.points);
    case 'quick':
      return [...quests].sort((a, b) => (a.estimatedMinutes ?? Infinity) - (b.estimatedMinutes ?? Infinity));
  }
}
