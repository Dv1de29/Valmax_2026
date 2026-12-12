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
  friends: '/friends' as Href,
  shop: '/shop' as Href,
  friendSearch: '/friends/search' as Href,
  profile: '/profile' as Href,
  squadInvite: '/squad/invite' as Href,
  settings: '/settings' as Href,
  developer: '/settings/developer' as Href,
  developerColors: '/settings/developer/colors' as Href,
  developerMap: '/settings/developer/map' as Href,
  /** My organization's task QR codes (dev only; organization members). */
  developerTaskCodes: '/settings/developer/task-codes' as Href,
  spinWheel: '/spin-wheel' as Href,
  prizes: '/prizes' as Href,
  /** In-app QR scanner for tasks. */
  taskScan: '/tasks/scan' as Href,
  /** Completes the QR task with this token (what a task QR's `valmax://tasks/qr/<token>` link opens). */
  taskQr: (token: string) => `/tasks/qr/${token}` as Href,
  /** One prize's voucher with its QR code. */
  prize: (id: string) => `/prizes/${id}` as Href,
} as const;
