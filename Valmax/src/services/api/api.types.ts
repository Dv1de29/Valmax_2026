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

/** Another user's public profile (backend `UserSummaryResponse`). No email. */
export interface UserSummaryApiResponse {
  id: string;
  username: string;
  displayName: string;
  /** Pass through `resolveFileUrl` (or just give it to `<Avatar>`). */
  avatarUrl: string | null;
}

/** How another user relates to the signed-in user (backend `FriendRelationship`). */
export type FriendRelationshipApi = 'NONE' | 'FRIENDS' | 'REQUEST_SENT' | 'REQUEST_RECEIVED';

/** `GET /api/users/search` item (backend `UserSearchResultResponse`). */
export interface UserSearchResultApiResponse {
  user: UserSummaryApiResponse;
  relationship: FriendRelationshipApi;
}

/** A friendship or friend request seen from the signed-in user (backend `FriendshipResponse`). */
export interface FriendshipApiResponse {
  /** Use it to accept, decline or cancel a request. */
  id: string;
  /** The other person. */
  user: UserSummaryApiResponse;
  relationship: FriendRelationshipApi;
  createdAt: string;
  respondedAt: string | null;
}

/** One page of a list endpoint `?page=0&size=10` (backend `PageResponse`). */
export interface PageApiResponse<T> {
  items: T[];
  /** Zero-based page index that was requested. */
  page: number;
  size: number;
  /** Items across all pages, e.g. the "· 6" next to a section title. */
  totalItems: number;
  /** Whether `page + 1` has items. */
  hasMore: boolean;
}

/** `POST /api/friends/requests` */
export interface SendFriendRequestPayload {
  userId: string;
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

/** Picture on a prize-wheel slice (backend `WheelIcon`). */
export type WheelIconApi = 'TICKET' | 'GIFT' | 'STAR' | 'CLOVER';

/** One slice of the prize wheel (backend `WheelSegmentResponse`). */
export interface WheelSegmentApiResponse {
  id: string;
  label: string;
  icon: WheelIconApi;
}

/** `GET /api/wheel` (backend `WheelResponse`): the slices, clockwise from the top. */
export interface WheelApiResponse {
  segments: WheelSegmentApiResponse[];
  /** `false` once I've spun today: one spin per festival day. */
  canSpin: boolean;
  /** ISO-8601: when the next spin unlocks (midnight, festival time); `null` if I can spin now. */
  nextSpinAt: string | null;
}

/** A prize the signed-in user won (backend `WonPrizeResponse`). */
export interface WonPrizeApiResponse {
  id: string;
  /** The wheel slice it came from, e.g. `free-water`. */
  segmentId: string;
  label: string;
  icon: WheelIconApi;
  /** Shown at the bar or stand to redeem it, e.g. `VMX-K7P2-Q9MD`. */
  voucherCode: string;
  /** ISO-8601. */
  wonAt: string;
}

/** `POST /api/wheel/spin` (backend `WheelSpinResponse`): the server picks where the wheel stops. */
export interface WheelSpinApiResponse {
  /** Index into `WheelApiResponse.segments`. */
  segmentIndex: number;
  prize: WheelSegmentApiResponse;
  /** The saved prize with its voucher code; `null` on the "better luck next time" slice. */
  wonPrize: WonPrizeApiResponse | null;
  /** ISO-8601: when the next spin unlocks (tomorrow at midnight, festival time). */
  nextSpinAt: string;
}
