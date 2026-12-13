import type { QuestBoardApiResponse } from './api.types';
import { getRequest } from './client';

/** `GET /api/quests` — every quest I can see with my status, my totals and today's battles. */
export const getQuestBoard = (): Promise<QuestBoardApiResponse> => getRequest<QuestBoardApiResponse>('/quests');
