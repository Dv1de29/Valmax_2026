/**
 * Request/response shapes exactly as the Spring Boot API sends them (camelCase fields,
 * mirroring the backend's DTO records). Convert to the app's own types in the service
 * file or the caller, not in components.
 */

/**
 * Error body the backend returns for failed requests (`ErrorResponse` in backend `common/error`).
 * `error` codes: `not_found`, `conflict`, `bad_request`, `validation_failed`, `malformed_json`,
 * `method_not_allowed`, `internal_error`, ... (Spring errors use the status name in snake_case).
 */
export interface ApiErrorBody {
  error: string;
  message: string;
  /** Per-field messages, only for `validation_failed` (e.g. `{ email: 'must be a well-formed email address' }`). */
  fields?: Record<string, string>;
}

/** `GET /api/health` */
export interface HealthApiResponse {
  status: 'ok';
}

export type UserRoleApi = 'USER' | 'ADMIN';

/** `GET /api/users/me` (backend `UserResponse`). Dates are ISO-8601 strings. */
export interface UserApiResponse {
  id: string;
  email: string;
  username: string;
  displayName: string;
  /** Path like `/api/files/avatars/x.jpg` (or a full URL); pass it through `resolveFileUrl`. */
  avatarUrl: string | null;
  role: UserRoleApi;
  createdAt: string;
}

/** `POST /api/auth/login | register | refresh` (backend `AuthResponse`). */
export interface AuthApiResponse {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  user: UserApiResponse;
}

/** `POST /api/auth/login` */
export interface LoginPayload {
  email: string;
  password: string;
}

/** `POST /api/auth/register` */
export interface RegisterPayload {
  email: string;
  /** 3-30 letters, digits, dots or underscores. */
  username: string;
  /** 8-72 characters. */
  password: string;
  displayName: string;
}

/** `POST /api/auth/refresh` and `POST /api/auth/logout` */
export interface RefreshTokenPayload {
  refreshToken: string;
}
