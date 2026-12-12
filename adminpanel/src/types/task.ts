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
