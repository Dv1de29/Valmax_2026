/** Matches com.example.backend.task.TaskType */
export const TASK_TYPES = [
  'Treasure Hunt',
  'Snapshot Challenges',
  'Skill Trials',
  'Crew Tasks',
  'UGC Content',
] as const;
export type TaskType = (typeof TASK_TYPES)[number];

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
}
