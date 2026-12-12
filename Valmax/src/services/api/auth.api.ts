import type { AuthApiResponse, LoginPayload, RefreshTokenPayload, RegisterPayload } from './api.types';
import { postRequest } from './client';

/** `POST /api/auth/login` — email + password for a fresh token pair. */
export const login = (payload: LoginPayload): Promise<AuthApiResponse> =>
  postRequest<AuthApiResponse, LoginPayload>('/auth/login', payload);

/** `POST /api/auth/register` — creates the account and signs it in. */
export const register = (payload: RegisterPayload): Promise<AuthApiResponse> =>
  postRequest<AuthApiResponse, RegisterPayload>('/auth/register', payload);

/** `POST /api/auth/logout` — revokes this device's refresh token. */
export const logout = (payload: RefreshTokenPayload): Promise<void> =>
  postRequest<void, RefreshTokenPayload>('/auth/logout', payload);
