import type { Href } from 'expo-router';

/**
 * App URLs. Navigate with these instead of string literals: `router.push(ROUTES.settings)`.
 *
 * Typed routes (`.expo/types/router.d.ts`) list index screens as `/index` and
 * `/settings/index`, while their real URLs are `/` and `/settings`, so this file
 * is the one place that types them as `Href`. Add an entry when you add a screen.
 */
export const ROUTES = {
  login: '/login' as Href,
  register: '/register' as Href,
  home: '/' as Href,
  map: '/map' as Href,
  /** The Map tab, gliding to this pin and opening it ("Show on map"); `at` makes each tap a new request. */
  mapPin: (pinId: string) => `/map?pin=${encodeURIComponent(pinId)}&at=${Date.now()}` as Href,
  friends: '/friends' as Href,
  shop: '/shop' as Href,
  quests: '/quests' as Href,
  friendSearch: '/friends/search' as Href,
  profile: '/profile' as Href,
  squadInvite: '/squad/invite' as Href,
  settings: '/settings' as Href,
  developer: '/settings/developer' as Href,
  developerColors: '/settings/developer/colors' as Href,
  developerMap: '/settings/developer/map' as Href,
  /** Every QR task's code (dev only). */
  developerTaskCodes: '/settings/developer/task-codes' as Href,
  /** Activities I can start (dev entry until tasks get their own screens). */
  developerActivities: '/settings/developer/activities' as Href,
  /** The hearing check without its daily time limits (dev only). */
  developerHearing: '/settings/developer/hearing' as Href,
  /** A player's profile page (tap anyone in Friends, search, squad or the leaderboard). */
  userProfile: (userId: string) => `/users/${userId}` as Href,
  /** My saved sets (Home → Festival lineup → My saved). */
  myLineup: '/my-lineup' as Href,
  /** Daily and festival XP rankings (Profile → Leaderboard). */
  leaderboard: '/leaderboard' as Href,
  /** All 7 festival archetypes, active status, and unlock requirements (Profile → Archetypes). */
  archetypes: '/archetypes' as Href,
  beNibiruCapture: '/benibiru/capture' as Href,
  beNibiruInstant: (id: string) => `/benibiru/instant/${id}` as Href,
  spinWheel: '/spin-wheel' as Href,
  prizes: '/prizes' as Href,
  /** Start an activity and show my QR for staff. */
  activity: (taskId: string) => `/tasks/activity/${taskId}` as Href,
  /** Staff: confirm the player's activity behind a scanned QR code. */
  activityClaim: (code: string) => `/tasks/activity/claim/${code}` as Href,
  /** My activity's result (opened by the TASK_COMPLETED socket event). */
  activityResult: (sessionId: string) => `/tasks/activity/session/${sessionId}` as Href,
  /** A hearing check: the digits-in-noise test before and after a show. */
  hearing: (taskId: string) => `/tasks/hearing/${taskId}` as Href,
  /** Pick a pop-battle variant to host (Profile → Games). */
  popBattles: '/battles/pop' as Href,
  /** Host a pop battle of a variant: my join QR, waiting for an opponent. */
  popBattleHost: (taskId: string) => `/battles/pop/host/${taskId}` as Href,
  /** What a hosted battle's QR opens: join it. */
  popBattleJoin: (code: string) => `/battles/pop/join/${code}` as Href,
  /** The battle itself: countdown, the bubble, the result. */
  popBattle: (battleId: string) => `/battles/pop/${battleId}` as Href,
  /** In-app QR scanner for tasks. */
  taskScan: '/tasks/scan' as Href,
  /** Completes the QR task with this token (what a task QR's `valmax://tasks/qr/<token>` link opens). */
  taskQr: (token: string) => `/tasks/qr/${token}` as Href,
  /** One prize's voucher with its QR code. */
  prize: (id: string) => `/prizes/${id}` as Href,
} as const;
