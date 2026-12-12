import { ApiError } from './api-error';
import type {
  CreateSquadPayload,
  InvitableFriendApiResponse,
  InviteToSquadPayload,
  JoinSquadPayload,
  PageApiResponse,
  SquadApiResponse,
  SquadInviteApiResponse,
} from './api.types';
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

/** Page size of the invite list. */
export const INVITABLE_PAGE_SIZE = 20;

/**
 * `GET /api/squads/me/invitable?query&page&size` — my friends who aren't in my squad, by name.
 * `query` matches username or name (blank = all). Each has `canInvite`, and a `reason` when not.
 */
export const getInvitableFriends = (
  query: string,
  page = 0,
  size = INVITABLE_PAGE_SIZE,
): Promise<PageApiResponse<InvitableFriendApiResponse>> =>
  getRequest<PageApiResponse<InvitableFriendApiResponse>>('/squads/me/invitable', { params: { query, page, size } });

/**
 * `POST /api/squads/me/invites` — invite a friend to my squad (any member may); they join by
 * accepting. Fails with 409 `squad_full`, `user_in_squad`, `already_invited` or 403 `not_friends`.
 */
export const inviteToSquad = (userId: string): Promise<SquadInviteApiResponse> =>
  postRequest<SquadInviteApiResponse, InviteToSquadPayload>('/squads/me/invites', { userId });

/** `GET /api/squads/invites` — invites waiting for my answer, newest first. */
export const getMySquadInvites = (): Promise<SquadInviteApiResponse[]> =>
  getRequest<SquadInviteApiResponse[]>('/squads/invites');

/**
 * `POST /api/squads/invites/{id}/accept` — join that squad (my other invites go away).
 * Fails with 409 `squad_full` (the invite stays), `already_in_squad`, or 404 `invite_not_found`.
 */
export const acceptSquadInvite = (inviteId: string): Promise<SquadApiResponse> =>
  postRequest<SquadApiResponse>(`/squads/invites/${inviteId}/accept`);

/** `POST /api/squads/invites/{id}/decline` — removes the invite. */
export const declineSquadInvite = (inviteId: string): Promise<void> =>
  postRequest<void>(`/squads/invites/${inviteId}/decline`);

/** `POST /api/squads/me/leave` — leave. A leaving leader hands over; a solo squad is deleted. */
export const leaveSquad = (): Promise<void> => postRequest<void>('/squads/me/leave');

/** `DELETE /api/squads/me/members/{userId}` — leader only: remove someone. */
export const removeSquadMember = (userId: string): Promise<SquadApiResponse> =>
  deleteRequest<SquadApiResponse>(`/squads/me/members/${userId}`);

/** `DELETE /api/squads/me` — leader only: delete the squad. */
export const deleteSquad = (): Promise<void> => deleteRequest('/squads/me');
