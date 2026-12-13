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

/** `ORGANIZATION_MEMBER`: the account works for an organization (festival staff, sponsor, …). */
export type UserRoleApi = 'USER' | 'ORGANIZATION_MEMBER' | 'ADMIN';

/** Persisted dynamic festival archetype (backend `ProfileArchetype`). */
export type ProfileArchetypeApi =
  | 'ROOKIE'
  | 'NIGHT_SCOUT'
  | 'DROP_HUNTER'
  | 'SQUAD_CAPTAIN'
  | 'ROCKSTAR'
  | 'PARTY_SOUL'
  | 'MAINSTAGE_LEGEND';

/** `POST /api/users/me/profile-type` */
export interface ProfileTypeApiResponse {
  profileType: ProfileArchetypeApi;
}

/** An organization embedded in other responses (backend `OrganizationSummaryResponse`). */
export interface OrganizationSummaryApiResponse {
  id: string;
  name: string;
}

/** `GET /api/users/me` (backend `UserResponse`). Dates are ISO-8601 strings. */
export interface UserApiResponse {
  id: string;
  email: string;
  username: string;
  displayName: string;
  /** Path like `/api/files/avatars/x.jpg` (or a full URL); pass it through `resolveFileUrl`. */
  avatarUrl: string | null;
  role: UserRoleApi;
  profileType?: ProfileArchetypeApi;
  /** Who they work for; `null` for regular festival-goers. */
  organization: OrganizationSummaryApiResponse | null;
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

/** One person in a squad (backend `SquadMemberResponse`). */
export interface SquadMemberApiResponse {
  user: UserSummaryApiResponse;
  leader: boolean;
  joinedAt: string;
}

/** The signed-in user's squad (backend `SquadResponse`). Only members ever see it. */
export interface SquadApiResponse {
  id: string;
  name: string;
  /** Share it to invite people, e.g. `7Q2K9F` (shown as `VALMAX-7Q2K9F` is fine too). */
  joinCode: string;
  leader: UserSummaryApiResponse;
  /** Oldest first, leader included. */
  members: SquadMemberApiResponse[];
  /** The limit, leader included (6). */
  maxMembers: number;
  /** XP multiplier per squad size, ascending. The one that applies: highest `minMembers` reached. */
  multiplierTiers: SquadMultiplierTierApi[];
  createdAt: string;
}

/** One row of the squad XP multiplier table (backend `SquadMultipliers.Tier`). */
export interface SquadMultiplierTierApi {
  /** Members needed, leader included. */
  minMembers: number;
  /** e.g. 1.5 */
  multiplier: number;
}

/** `GET /api/squads/me/invitable` item (backend `InvitableFriendResponse`): a friend not in my squad. */
export interface InvitableFriendApiResponse {
  user: UserSummaryApiResponse;
  /** Whether an invite can be sent now. */
  canInvite: boolean;
  /** Why not, when `canInvite` is false. */
  reason: CannotInviteReasonApi | null;
}

/** Backend `CannotInviteReason`. */
export type CannotInviteReasonApi =
  /** They're already in a squad (one squad per user). */
  | 'IN_SQUAD'
  /** They already have a pending invite to my squad. */
  | 'ALREADY_INVITED';

/** `POST /api/squads/me/invites` */
export interface InviteToSquadPayload {
  userId: string;
}

/**
 * A pending squad invite (backend `SquadInviteResponse`), as the invited person sees it.
 * Invites only exist while pending: accepting or declining removes them.
 */
export interface SquadInviteApiResponse {
  /** Use it to accept or decline. */
  id: string;
  squadId: string;
  squadName: string;
  memberCount: number;
  maxMembers: number;
  leader: UserSummaryApiResponse;
  invitee: UserSummaryApiResponse;
  invitedBy: UserSummaryApiResponse;
  createdAt: string;
}

/** `POST /api/squads` */
export interface CreateSquadPayload {
  /** 1-40 characters. */
  name: string;
}

/** `POST /api/squads/join` */
export interface JoinSquadPayload {
  /** Case and a `VALMAX-` prefix are ignored. */
  code: string;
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

/** Picture of a prize: on its wheel slice, shop voucher and in My prizes (backend `PrizeIcon`). */
export type PrizeIconApi = 'TICKET' | 'GIFT' | 'STAR' | 'CLOVER';

/** One slice of the prize wheel (backend `WheelSegmentResponse`). */
export interface WheelSegmentApiResponse {
  id: string;
  label: string;
  icon: PrizeIconApi;
}

/** `GET /api/wheel` (backend `WheelResponse`): the slices, clockwise from the top. */
export interface WheelApiResponse {
  segments: WheelSegmentApiResponse[];
  /** `false` once I've spun today: one spin per festival day. */
  canSpin: boolean;
  /** ISO-8601: when the next spin unlocks (midnight, festival time); `null` if I can spin now. */
  nextSpinAt: string | null;
}

/** Where a voucher stands (backend `VoucherStatus`), worked out by the server from `usedAt` / `expiresAt`. */
export type VoucherStatusApi = 'ACTIVE' | 'USED' | 'EXPIRED';

/** Where a voucher in My prizes came from (backend `PrizeSource`). */
export type PrizeSourceApi = 'WHEEL' | 'SHOP';

/** A voucher in My prizes, won on the wheel or bought in the shop (backend `WonPrizeResponse`). Dates are ISO-8601. */
export interface WonPrizeApiResponse {
  id: string;
  source: PrizeSourceApi;
  /** The wheel slice or shop item it came from, e.g. `free-water` or `official-tshirt`. */
  segmentId: string;
  label: string;
  icon: PrizeIconApi;
  /** Shown as a QR at the stand to redeem it, e.g. `VMX-K7P2-Q9MD`. */
  voucherCode: string;
  /** Where to redeem it, e.g. `Bar Laguna, Beach Stage`; `null` for older prizes. */
  location: string | null;
  wonAt: string;
  /** Last moment to redeem it; `null` means it never expires. */
  expiresAt: string | null;
  /** When a stand redeemed it, or `null`. */
  usedAt: string | null;
  status: VoucherStatusApi;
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

/** Shop filter chips (backend `ShopCategory`). */
export type ShopCategoryApi = 'FOOD' | 'DRINKS' | 'MERCH' | 'PERKS';

/** Picture on a shop item's tile (backend `ShopIcon`). */
export type ShopIconApi = 'FOOD' | 'DRINK' | 'FAST_LANE' | 'SHIRT' | 'QUEUE' | 'FRAME';

/** An item in the shop, seen by the signed-in user (backend `ShopItemResponse`). */
export interface ShopItemApiResponse {
  id: string;
  name: string;
  category: ShopCategoryApi;
  /** Where to pick it up, e.g. `Merch Tent, Main Gate`. */
  location: string;
  /** In coins. */
  price: number;
  icon: ShopIconApi;
  /** Shown in the featured carousel above the grid (several can be). */
  featured: boolean;
  /** Whether I already bought it (each item once). */
  purchased: boolean;
  /** My voucher for it once bought, shown as a QR at `location`; otherwise `null`. */
  voucherCode: string | null;
}

/** `GET /api/shop` (backend `ShopResponse`): my coins and every item, the featured offer first. */
export interface ShopApiResponse {
  coins: number;
  items: ShopItemApiResponse[];
}

/** `POST /api/shop/items/{id}/purchase` (backend `PurchaseResponse`): my balance after paying, and the item now purchased. */
export interface PurchaseApiResponse {
  coins: number;
  item: ShopItemApiResponse;
}

/** Wristband tier, earned by level (backend `Wristband`). */
export type WristbandApi = 'ROOKIE' | 'MAINSTAGE' | 'LEGEND';

/** `GET /api/users/me/progress` (backend `PlayerProgressResponse`): the numbers on Home's hero card. */
/** `GET /api/users/profile/{id}`: a player's profile page. `me` is true on my own. Never includes their email. */
export interface UserProfileApiResponse {
  user: UserSummaryApiResponse;
  progress: PlayerProgressApiResponse;
  me: boolean;
}

export interface PlayerProgressApiResponse {
  xp: number;
  level: number;
  /** XP at which the current level started (for the progress bar). */
  levelStartXp: number;
  /** XP at which the next level starts. */
  nextLevelXp: number;
  wristband: WristbandApi;
  coins: number;
  /** 0 to `maxHype` stars. */
  hypeLevel: number;
  maxHype: number;
  /** Today's festival day (1-based), or `null` before or after the festival. */
  festivalDay: number | null;
  festivalDays: number;
  profileType?: ProfileArchetypeApi;
}

/** One set in the line-up (backend `LineupArtistResponse`). Dates are ISO-8601. */
export interface LineupArtistApiResponse {
  id: string;
  name: string;
  /** e.g. `House / Disco` */
  genre: string;
  /** e.g. `Ocean Drive` */
  stage: string;
  /** Festival day it belongs to (a set after midnight counts for the evening before). */
  festivalDay: number;
  startsAt: string;
  endsAt: string;
  /** Whether I saved it ("Save set"). */
  saved: boolean;
}

/** `GET /api/lineup` (backend `LineupResponse`): the sets in time order. */
export interface LineupApiResponse {
  artists: LineupArtistApiResponse[];
}

/** `POST /api/tasks/qr/complete` body: the token from the task's QR code (`valmax://tasks/qr/<token>`). */
export interface CompleteQrTaskPayload {
  token: string;
}

/**
 * A task I just completed: from a QR scan, a staff-confirmed activity, or the `TASK_COMPLETED` socket
 * event (backend `TaskCompletionResponse`).
 */
export interface TaskCompletionApiResponse {
  sessionId: string;
  taskId: string;
  title: string;
  /** The task's base points. */
  points: number;
  /** My squad multiplier when I scanned; 1 without a squad. */
  multiplier: number;
  /** `points × multiplier`, rounded. */
  xpEarned: number;
  totalXp: number;
  level: number;
}

/** What a place on the map is (backend `MapLocationCategory`). */
export type MapLocationCategoryApi =
  | 'VENUE'
  | 'EXPERIENCE'
  | 'SPORT'
  | 'MUSIC'
  | 'FOOD'
  | 'BAR'
  | 'FASHION'
  | 'PARTNER'
  | 'FACILITY'
  | 'LANDMARK'
  | 'OTHER';

/** A place on the festival map (backend `MapLocationResponse`): one pin of the map module's `nibiru_pins.json`. */
export interface MapLocationApiResponse {
  /** The pin's `id` in the map file (`A`, `E_kart`, `acces_N`, …). Tasks are placed by it. */
  pinId: string;
  name: string;
  category: MapLocationCategoryApi;
  /** 0..1 from the map image's left edge. */
  x: number;
  /** 0..1 from the map image's top edge. */
  y: number;
}

/** Where a task happens (backend `TaskLocationResponse`): the map pin's id and its name. */
export interface TaskLocationApiResponse {
  pinId: string;
  name: string;
}

/** A QR task with what its QR code holds (backend `QrTaskCodeResponse`; dev-only list). */
export interface QrTaskCodeApiResponse {
  taskId: string;
  title: string;
  points: number;
  active: boolean;
  /** Who runs the task. */
  organizationName: string;
  qrToken: string;
  /** Put this in the QR code: `valmax://tasks/qr/<qrToken>`. */
  link: string;
  /** Where the QR hangs on the map; `null` when not tied to a place. */
  location: TaskLocationApiResponse | null;
}

/** An activity I can start (backend `ActivityTaskResponse`). Staff of its organization confirm it. */
export interface ActivityTaskApiResponse {
  taskId: string;
  title: string;
  description: string | null;
  points: number;
  organizationName: string;
  /** Where it happens on the map; `null` when not tied to a place. */
  location: TaskLocationApiResponse | null;
}

/** My started activity with the QR to show staff (backend `ActivityClaimResponse`). */
export interface ActivityClaimApiResponse {
  sessionId: string;
  taskId: string;
  title: string;
  points: number;
  /** One-time code; build the QR's link with `activityClaimLink(claimCode)`. */
  claimCode: string;
  /** `valmax://tasks/activity/claim/<claimCode>` (the store-build form). */
  link: string;
  /** ISO time the code stops working (15 minutes after starting). */
  expiresAt: string;
}

export type TaskSessionStatusApi = 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED';

/** Where my activity attempt stands (backend `ActivitySessionResponse`). */
export interface ActivitySessionApiResponse {
  sessionId: string;
  taskId: string;
  title: string;
  status: TaskSessionStatusApi;
  /** When my QR stops working; `null` once completed. */
  claimExpiresAt: string | null;
  /** The reward, once `status` is `COMPLETED`. */
  result: TaskCompletionApiResponse | null;
}

/** What staff see after scanning a player's activity QR (backend `ActivityClaimPreviewResponse`). */
export interface ActivityClaimPreviewApiResponse {
  sessionId: string;
  taskId: string;
  title: string;
  points: number;
  player: UserSummaryApiResponse;
  expiresAt: string;
}

/** Staff confirmed a player's activity (backend `ActivityConfirmationResponse`). */
export interface ActivityConfirmationApiResponse {
  player: UserSummaryApiResponse;
  result: TaskCompletionApiResponse;
}

/** A pop-battle variant an organization runs (backend `PopBattleVariantResponse`). */
export interface PopBattleVariantApiResponse {
  taskId: string;
  title: string;
  description: string | null;
  /** First to this many pops wins… */
  targetTaps: number;
  /** …or whoever has more when this runs out. */
  durationSeconds: number;
  points: number;
  active: boolean;
  organizationName: string;
}

/** Pop battles I've played today of the daily maximum (backend `PopBattleAllowanceResponse`). */
export interface PopBattleAllowanceApiResponse {
  used: number;
  max: number;
  remaining: number;
}

/** My hosted battle with the QR to show my opponent (backend `PopBattleHostResponse`). */
export interface PopBattleHostApiResponse {
  battleId: string;
  taskId: string;
  title: string;
  targetTaps: number;
  durationSeconds: number;
  points: number;
  /** One-time code; build the QR's link with `battleJoinLink(joinCode)`. */
  joinCode: string;
  link: string;
  /** ISO time the code stops working (2 minutes). */
  expiresAt: string;
  /** Battles I can still play today; this one counts once someone joins. */
  battlesLeftToday: number;
}

export type PopBattleStatusApi = 'WAITING' | 'RUNNING' | 'FINISHED' | 'CANCELLED';

/** A pop battle as both players see it (backend `PopBattleResponse`); also in the `BATTLE_*` socket events. */
export interface PopBattleApiResponse {
  battleId: string;
  taskId: string;
  title: string;
  targetTaps: number;
  durationSeconds: number;
  points: number;
  status: PopBattleStatusApi;
  host: UserSummaryApiResponse;
  opponent: UserSummaryApiResponse | null;
  /** When tapping starts (after the 3-2-1) and ends; `null` while waiting. */
  startsAt: string | null;
  endsAt: string | null;
  /** The server's time when this was sent: count down by the server's clock, not the phone's. */
  serverNow: string;
  hostTaps: number;
  opponentTaps: number;
  /** `null` until finished, and on a draw. */
  winnerId: string | null;
  draw: boolean;
  hostXp: number | null;
  opponentXp: number | null;
}

/** Messages the server pushes over the app's socket (`/ws`). */
export type SocketEventApi =
  | { type: 'TASK_COMPLETED'; result: TaskCompletionApiResponse }
  /** The opponent scanned the QR: count down to `battle.startsAt`. */
  | { type: 'BATTLE_STARTING'; battle: PopBattleApiResponse }
  /** Someone reported taps. */
  | { type: 'BATTLE_PROGRESS'; battle: PopBattleApiResponse }
  | { type: 'BATTLE_FINISHED'; battle: PopBattleApiResponse }
  /** Someone sent me a friend request. */
  | { type: 'FRIEND_REQUEST'; from: UserSummaryApiResponse }
  /** A friend removed me. */
  | { type: 'FRIEND_REMOVED'; by: UserSummaryApiResponse }
  /** A friend invited me to their squad. */
  | { type: 'SQUAD_INVITE'; invite: SquadInviteApiResponse }
  /** The leader removed me from the squad. */
  | { type: 'SQUAD_KICKED'; squadName: string; by: UserSummaryApiResponse }
  /** The leader deleted my squad. */
  | { type: 'SQUAD_DELETED'; squadName: string; by: UserSummaryApiResponse }
  /** To everyone: an organizer hid a new package. */
  | { type: 'DROP_SPAWNED'; drop: MapDropApiResponse }
  /** To everyone: someone collected a package. */
  | { type: 'DROP_COLLECTED'; dropId: string };


/** Which leaderboard (backend `LeaderboardPeriod`): XP earned today, or all XP over the festival. */
export type LeaderboardPeriodApi = 'DAILY' | 'FESTIVAL';

/** One player on a leaderboard. Equal XP share a rank (1, 2, 2, 4). */
export interface LeaderboardEntryApiResponse {
  rank: number;
  user: UserSummaryApiResponse;
  xp: number;
  /** My own row. */
  isMe: boolean;
}

/** A leaderboard (backend `LeaderboardResponse`): the top players, most XP first, and where I stand. */
export interface LeaderboardApiResponse {
  period: LeaderboardPeriodApi;
  /** The festival day (`YYYY-MM-DD`) of a `DAILY` board; `null` for `FESTIVAL`. */
  day: string | null;
  entries: LeaderboardEntryApiResponse[];
  /** My XP on this board; `rank` is `null` while I have none on it. */
  me: { rank: number | null; xp: number };
}

/** A task on a map pin with my status (backend `MapTaskResponse`). Done through its own flow, not on the map. */
export interface MapTaskApiResponse {
  taskId: string;
  kind: 'QR_CODE' | 'ACTIVITY';
  pinId: string;
  title: string;
  description: string | null;
  /** XP before any squad bonus. */
  points: number;
  /** `IN_PROGRESS`: an activity QR was issued and is waiting for staff. */
  status: 'AVAILABLE' | 'IN_PROGRESS' | 'COMPLETED';
}

/**
 * A hidden package (backend `MapDropResponse`), the same for every player; shaped like the map module's
 * `SecretDropDto`. Collecting it pays `rewardXp × multiplier`.
 */
export interface MapDropApiResponse {
  id: string;
  label: string;
  areaName: string;
  xPercent: number;
  yPercent: number;
  rewardXp: number;
  multiplier: number;
  /** Always `null` (no perks). */
  perk: string | null;
  status: 'ACTIVE' | 'COLLECTED' | 'EXPIRED';
  reason: 'SEED' | 'BOTTLENECK' | 'ORGANIZER';
  nearPinId: string | null;
  spawnedAt: string;
  /** `null`: never expires. */
  expiresAt: string | null;
}

/** My map (backend `MapStateResponse`). */
export interface MapStateApiResponse {
  /** Places I've walked up to; always includes the entrance. */
  unlockedPinIds: string[];
  /** XP from unlocking places (in my total too; task XP is separate). */
  pinXp: number;
  /** XP from hidden packages I collected (in my total too). */
  packageXp: number;
  tasks: MapTaskApiResponse[];
  /** Every package still out there, plus the ones I collected. */
  drops: MapDropApiResponse[];
}

/** After collecting a hidden package (backend `MapDropClaimResponse`). */
export interface MapDropClaimApiResponse {
  drop: MapDropApiResponse;
  /** 0 when I had already collected it. */
  xpAwarded: number;
  packageXp: number;
}

/** After walking up to a place (backend `MapUnlockResponse`). */
export interface MapUnlockApiResponse {
  pinId: string;
  unlockedPinIds: string[];
  /** 0 when it was already unlocked (or is an entrance). */
  xpAwarded: number;
  pinXp: number;
}

/** Kinds of task on the quest board (backend `TaskType` JSON values the app can play). */
export type QuestTypeApi = 'QR Code' | 'Activity' | 'Pop Battle' | 'Hearing Check';

export type QuestDifficultyApi = 'EASY' | 'MEDIUM' | 'HARD';

/** Where a quest stands for me (backend `QuestStatus`). */
export type QuestStatusApi = 'AVAILABLE' | 'IN_PROGRESS' | 'COMPLETED' | 'LOCKED';

/** Why a `LOCKED` quest can't be done now: it opens at `startsAt`, or today's battles are used up. */
export type QuestLockReasonApi = 'UPCOMING' | 'DAILY_LIMIT';

/** One quest on my board (backend `QuestResponse`). */
export interface QuestApiResponse {
  taskId: string;
  type: QuestTypeApi;
  /** `null` for a secret quest I haven't found yet. */
  title: string | null;
  /** `null` for an undiscovered secret quest (or when the task has none). */
  description: string | null;
  /** Where to look, for an undiscovered secret quest; otherwise `null`. */
  hint: string | null;
  points: number;
  difficulty: QuestDifficultyApi | null;
  estimatedMinutes: number | null;
  featured: boolean;
  secret: boolean;
  /** Needs other players (pop battles, group tasks). */
  social: boolean;
  organizationName: string;
  /** The presenting brand, when the task's organization is a sponsor. */
  sponsorName: string | null;
  locationName: string | null;
  /** The map pin it happens at (`nibiru_pins.json` id, e.g. `A`), or `null` if anywhere. */
  pinId: string | null;
  startsAt: string | null;
  endsAt: string | null;
  status: QuestStatusApi;
  lockReason: QuestLockReasonApi | null;
  /** My waiting attempt when `IN_PROGRESS` (an activity whose QR I've shown). */
  sessionId: string | null;
  /** What I got, when `COMPLETED`. */
  xpEarned: number | null;
  completedAt: string | null;
  /** Pop battles only. */
  targetTaps: number | null;
  durationSeconds: number | null;
}

/** `GET /api/quests` (backend `QuestBoardResponse`). */
export interface QuestBoardApiResponse {
  /** Featured first, then what I can do, then locked, then done. */
  quests: QuestApiResponse[];
  /** One-time quests I've completed / on the board (pop battles repeat, so they don't count). */
  completed: number;
  total: number;
  /** XP from all my completed task sessions, battles included. */
  xpEarned: number;
  /** Today's pop battles. */
  battles: PopBattleAllowanceApiResponse;
}

export type BeNibiruRewardTypeApi = 'CAPTURE' | 'SHARE';

export interface ClaimBeNibiruRewardApiRequest {
  type: BeNibiruRewardTypeApi;
  cycleId: string;
  captureId: string;
}

export interface BeNibiruRewardApiResponse {
  type: BeNibiruRewardTypeApi;
  coinsAwarded: number;
  xpAwarded: number;
  coins: number;
  totalXp: number;
  level: number;
}

// ── Hearing checks ───────────────────────────────────────────────────────────

/** How far I am in a hearing check's current cycle (12:00 to 12:00 the next day). */
export type HearingStepApi = 'NOT_STARTED' | 'BEFORE_DONE' | 'COMPLETED';

/** Which of the cycle's two tests: `BEFORE` 12:00–18:00, `AFTER` the next morning 06:00–12:00. */
export type HearingPhaseApi = 'BEFORE' | 'AFTER';

/** Why no test can be taken right now (`nextOpensAt` says until when). */
export type HearingWaitReasonApi = 'WAIT_FOR_AFTER' | 'COOLDOWN' | 'MISSED_BEFORE' | 'DONE_TODAY';

/** `POST …/before` and `…/after`: a finished test. `score` in dB SNR, -30 to 20, lower is better. */
export interface HearingResultApiRequest {
  score: number;
  headphones: boolean;
}

export interface HearingResultApiResponse {
  score: number;
  headphones: boolean;
  recordedAt: string;
}

/**
 * `GET /api/tasks/hearing/{taskId}` (and both tests' responses): the check and my current cycle. `points` pays
 * for the "after" test (× squad bonus), `baselineXp` for the "before" one. `timeLimits` is false on the dev
 * endpoints (no daily windows or cooldown).
 */
export interface HearingCheckApiResponse {
  taskId: string;
  title: string;
  description: string | null;
  points: number;
  baselineXp: number;
  /** The cycle's day, `YYYY-MM-DD` (the day its 12:00 start falls on). */
  day: string;
  timeLimits: boolean;
  step: HearingStepApi;
  /** The test I can take now, or `null`. */
  available: HearingPhaseApi | null;
  waitReason: HearingWaitReasonApi | null;
  nextOpensAt: string | null;
  before: HearingResultApiResponse | null;
  after: HearingResultApiResponse | null;
  /** The reward for this cycle, once the "after" test is done. */
  completion: TaskCompletionApiResponse | null;
}
