import { Platform } from 'react-native';

import type {
  PlayerProgressApiResponse,
  ProfileTypeApiResponse,
  UserApiResponse,
  UserProfileApiResponse,
  UserSearchResultApiResponse,
} from './api.types';
import { deleteRequest, getRequest, postRequest, putRequest } from './client';

/** A local image ready to upload, e.g. from the image picker after resizing. */
export interface LocalImage {
  uri: string;
  /** e.g. `image/jpeg` */
  mimeType: string;
  /** e.g. `avatar.jpg` */
  name: string;
}

/** `GET /api/users/me` — the signed-in user's profile. */
export const getMe = (): Promise<UserApiResponse> => getRequest<UserApiResponse>('/users/me');

/** `GET /api/users/me/progress` — XP, level, wristband, coins, hype, festival day and profileType. */
export const getMyProgress = (): Promise<PlayerProgressApiResponse> =>
  getRequest<PlayerProgressApiResponse>('/users/me/progress');

/** `GET /api/users/profile/{id}` — a player's profile page: who, level, XP, coins, archetype. 404 if unknown. */
export const getUserProfile = (userId: string): Promise<UserProfileApiResponse> =>
  getRequest<UserProfileApiResponse>(`/users/profile/${userId}`);

/** `POST /api/users/me/profile-type` — recomputes and persists the user's dynamic festival archetype. */
export const syncMyProfileType = (discoveryPercent?: number | null): Promise<ProfileTypeApiResponse> =>
  postRequest<ProfileTypeApiResponse>(
    '/users/me/profile-type',
    discoveryPercent !== undefined && discoveryPercent !== null ? { discoveryPercent } : {},
  );

/**
 * `GET /api/users/search` — other users whose username or name contains `query`
 * (case-insensitive, leading `@` ignored), at most `limit` (1-50, default 20), each with my
 * relationship to them. A blank query returns `[]`.
 */
export const searchUsers = (query: string, limit = 20): Promise<UserSearchResultApiResponse[]> =>
  getRequest<UserSearchResultApiResponse[]>('/users/search', { params: { query, limit } });

/**
 * `PUT /api/users/me/avatar` — replaces the profile photo (JPEG/PNG/WebP, max 5 MB).
 * Returns the updated profile, whose `avatarUrl` points at the new photo.
 */
export async function uploadAvatar(image: LocalImage): Promise<UserApiResponse> {
  const form = new FormData();
  if (Platform.OS === 'web') {
    // Browsers need a real Blob; the picker gives a blob:/data: URI.
    const blob = await (await fetch(image.uri)).blob();
    form.append('file', blob, image.name);
    return putRequest<UserApiResponse>('/users/me/avatar', form);
  }
  // React Native's FormData reads the file from disk given { uri, name, type }.
  form.append('file', { uri: image.uri, name: image.name, type: image.mimeType } as unknown as Blob);
  return putRequest<UserApiResponse>('/users/me/avatar', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
}

/** `DELETE /api/users/me/avatar` — removes the profile photo. */
export const removeAvatar = (): Promise<UserApiResponse> => deleteRequest<UserApiResponse>('/users/me/avatar');
