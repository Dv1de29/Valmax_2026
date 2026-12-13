import { TASK_DIFFICULTIES, type TaskDifficulty } from '@/types/task';

/** The quest-board fields as the backend takes them; `null` means "not set". */
export interface QuestFields {
  featured: boolean;
  secret: boolean;
  difficulty: TaskDifficulty | null;
  estimatedMinutes: number | null;
  sponsorName: string | null;
}

/** Reads and checks the quest-board fields of a create request body. */
export function parseQuestFields(body: Record<string, unknown>): { value: QuestFields } | { error: string } {
  const rawDifficulty = body.difficulty;
  let difficulty: TaskDifficulty | null = null;
  if (rawDifficulty !== null && rawDifficulty !== undefined && rawDifficulty !== '') {
    const matched = TASK_DIFFICULTIES.find((d) => d === String(rawDifficulty).trim().toUpperCase());
    if (!matched) return { error: `Difficulty must be one of ${TASK_DIFFICULTIES.join(', ')}.` };
    difficulty = matched;
  }

  const rawMinutes = body.estimatedMinutes;
  let estimatedMinutes: number | null = null;
  if (rawMinutes !== null && rawMinutes !== undefined && rawMinutes !== '') {
    estimatedMinutes = Number(rawMinutes);
    if (!Number.isInteger(estimatedMinutes) || estimatedMinutes < 1) {
      return { error: 'Estimated minutes must be a whole number of at least 1.' };
    }
  }

  const sponsorName = typeof body.sponsorName === 'string' && body.sponsorName.trim() ? body.sponsorName.trim() : null;
  if (sponsorName && sponsorName.length > 80) return { error: 'Sponsor name must be at most 80 characters.' };

  return {
    value: {
      featured: body.featured === true,
      secret: body.secret === true,
      difficulty,
      estimatedMinutes,
      sponsorName,
    },
  };
}
