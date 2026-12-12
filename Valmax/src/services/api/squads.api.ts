import { ApiError } from './api-error';
import type { CreateSquadPayload, JoinSquadPayload, SquadApiResponse } from './api.types';
import { deleteRequest, getRequest, postRequest } from './client';

/**
 * `GET /api/squads/me` — my squad, or `null` if I'm not in one
 * (the backend answers 404 `not_in_squad`, which isn't an error for the app).
 */
export async function getMySquad(): Promise<SquadApiResponse | null> {
  try {
    return await getRequest<SquadApiResponse>('/squads/me');
  } catch (error) {
    if (error instanceof ApiError && error.code === 'not_in_squad') return null;
    throw error;
  }
}

/** `POST /api/squads` — create a squad I lead. 409 `already_in_squad` if I'm in one. */
export const createSquad = (name: string): Promise<SquadApiResponse> =>
  postRequest<SquadApiResponse, CreateSquadPayload>('/squads', { name });

/**
 * `POST /api/squads/join` — join with a code. Fails with 404 `squad_not_found`,
 * 409 `squad_full` or 409 `already_in_squad`.
 */
export const joinSquad = (code: string): Promise<SquadApiResponse> =>
  postRequest<SquadApiResponse, JoinSquadPayload>('/squads/join', { code });

/** `POST /api/squads/me/leave` — leave. A leaving leader hands over; a solo squad is deleted. */
export const leaveSquad = (): Promise<void> => postRequest<void>('/squads/me/leave');

/** `DELETE /api/squads/me/members/{userId}` — leader only: remove someone. */
export const removeSquadMember = (userId: string): Promise<SquadApiResponse> =>
  deleteRequest<SquadApiResponse>(`/squads/me/members/${userId}`);

/** `DELETE /api/squads/me` — leader only: delete the squad. */
export const deleteSquad = (): Promise<void> => deleteRequest('/squads/me');
