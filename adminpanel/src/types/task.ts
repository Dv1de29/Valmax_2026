/**
 * Matches com.example.backend.task.TaskType. The first three are the kinds players can do in the app,
 * so only they show up on its Quests board.
 */
export const TASK_TYPES = [
  'QR Code',
  'Activity',
  'Pop Battle',
  'Treasure Hunt',
  'Snapshot Challenges',
  'Skill Trials',
  'Crew Tasks',
  'UGC Content',
] as const;
export type TaskType = (typeof TASK_TYPES)[number];

/** Kinds the app's quest board shows (backend `QuestService.PLAYABLE`). */
export const QUEST_BOARD_TYPES: readonly TaskType[] = ['QR Code', 'Activity', 'Pop Battle'];

/** Matches com.example.backend.task.TaskDifficulty */
export const TASK_DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'] as const;
export type TaskDifficulty = (typeof TASK_DIFFICULTIES)[number];

/** JSON Schema of the quest-board fields, shared by the AI draft tool and the MCP create/update tools. */
export const QUEST_FIELDS_SCHEMA = {
  featured: { type: 'boolean', description: 'Show it big at the top of the app\'s Quests board.' },
  secret: {
    type: 'boolean',
    description: 'Hidden quest: players see only a location hint until they complete it.',
  },
  difficulty: { type: 'string', enum: [...TASK_DIFFICULTIES], description: 'EASY, MEDIUM or HARD.' },
  estimatedMinutes: { type: 'integer', description: 'Rough time to complete, in minutes (>= 1).' },
  sponsorName: {
    type: 'string',
    description: 'Sponsor brand presenting it ("Presented by …"); created if new. Omit for festival-run tasks.',
  },
} as const;

export const TASK_CATEGORIES = ['main', 'optional'] as const;
export type TaskCategory = (typeof TASK_CATEGORIES)[number];

/** Matches com.example.backend.task.dto.TaskResponse */
export interface TaskRecord {
  id: string;
  type: TaskType;
  category?: TaskCategory;
  title: string;
  description: string | null;
  points: number;
  organizationId: string;
  organizationName: string;
  locationId: string | null;
  minParticipants: number;
  maxParticipants: number;
  startsAt: string | null;
  endsAt: string | null;
  active: boolean;
  featured: boolean;
  secret: boolean;
  difficulty: TaskDifficulty | null;
  estimatedMinutes: number | null;
  /** The organization's name when it's a sponsor, else null. */
  sponsorName: string | null;
  organizationName: string;
  createdAt: string;
  updatedAt: string;
  version: number;
}

/** Draft values populated by the AI assistant into TaskInserter for manual admin review before saving. */
export interface TaskDraft {
  type?: TaskType;
  category?: TaskCategory;
  title?: string;
  description?: string;
  points?: number;
  locationId?: string;
  minParticipants?: number;
  maxParticipants?: number;
  startsAt?: string;
  endsAt?: string;
  active?: boolean;
  featured?: boolean;
  secret?: boolean;
  difficulty?: TaskDifficulty;
  estimatedMinutes?: number;
  sponsorName?: string;
}
