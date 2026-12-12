import type {
  FriendshipApiResponse,
  PageApiResponse,
  SendFriendRequestPayload,
  UserSearchResultApiResponse,
} from './api.types';
import { deleteRequest, getRequest, postRequest } from './client';

/** Default page size of the friends lists. */
export const FRIENDS_PAGE_SIZE = 10;

type Page = PageApiResponse<FriendshipApiResponse>;

/** `GET /api/friends?page&size` — my friends, by name. `page` starts at 0. */
export const getFriends = (page = 0, size = FRIENDS_PAGE_SIZE): Promise<Page> =>
  getRequest<Page>('/friends', { params: { page, size } });

/** `GET /api/friends/suggested?limit=10` — random people I could add (not friends, nothing pending). */
export const getSuggestedFriends = (limit = FRIENDS_PAGE_SIZE): Promise<UserSearchResultApiResponse[]> =>
  getRequest<UserSearchResultApiResponse[]>('/friends/suggested', { params: { limit } });

/** `DELETE /api/friends/{userId}` — unfriend. */
export const removeFriend = (userId: string): Promise<void> => deleteRequest(`/friends/${userId}`);

/** `GET /api/friends/requests/incoming?page&size` — requests waiting for my answer, newest first. */
export const getIncomingRequests = (page = 0, size = FRIENDS_PAGE_SIZE): Promise<Page> =>
  getRequest<Page>('/friends/requests/incoming', { params: { page, size } });

/** `GET /api/friends/requests/outgoing?page&size` — requests I sent, newest first. */
export const getOutgoingRequests = (page = 0, size = FRIENDS_PAGE_SIZE): Promise<Page> =>
  getRequest<Page>('/friends/requests/outgoing', { params: { page, size } });

/**
 * `POST /api/friends/requests` — returns `relationship: 'REQUEST_SENT'`, or `'FRIENDS'` if they
 * had already asked me. Fails with 409 `already_friends` / `request_already_sent`.
 */
export const sendFriendRequest = (userId: string): Promise<FriendshipApiResponse> =>
  postRequest<FriendshipApiResponse, SendFriendRequestPayload>('/friends/requests', { userId });

/** `POST /api/friends/requests/{id}/accept` — accept a request sent to me. */
export const acceptFriendRequest = (requestId: string): Promise<FriendshipApiResponse> =>
  postRequest<FriendshipApiResponse>(`/friends/requests/${requestId}/accept`);

/** `POST /api/friends/requests/{id}/decline` — decline a request sent to me. */
export const declineFriendRequest = (requestId: string): Promise<void> =>
  postRequest<void>(`/friends/requests/${requestId}/decline`);

/** `DELETE /api/friends/requests/{id}` — cancel a request I sent. */
export const cancelFriendRequest = (requestId: string): Promise<void> =>
  deleteRequest(`/friends/requests/${requestId}`);
