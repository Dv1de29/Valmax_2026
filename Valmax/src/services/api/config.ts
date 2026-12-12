import { Platform } from 'react-native';

/**
 * Where the Spring Boot backend (`backend/`) is.
 *
 * Set `EXPO_PUBLIC_API_URL` (host only, no `/api`) in `.env.local` to override:
 * - Android emulator: `http://10.0.2.2:8080` (default on Android)
 * - iOS simulator / web: `http://localhost:8080` (default elsewhere)
 * - Physical phone on Wi-Fi: `http://<your-lan-ip>:8080`
 *
 * Restart Metro after changing `.env.local`.
 */
const API_PREFIX = '/api';
const HOST_FALLBACK_ANDROID = 'http://10.0.2.2:8080';
const HOST_FALLBACK_LOCAL = 'http://localhost:8080';

/** Backend origin without a trailing slash, e.g. `http://192.168.1.20:8080`. */
export const API_HOST =
  process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '') ||
  (Platform.OS === 'android' ? HOST_FALLBACK_ANDROID : HOST_FALLBACK_LOCAL);

/** Base URL for API calls, including the `/api` prefix. */
export const API_URL = `${API_HOST}${API_PREFIX}`;

/** Give up on a request after this long (ms). */
export const API_TIMEOUT = 15_000;

/**
 * Turns a file URL from the backend into one an `<Image>` can load. The backend returns
 * paths like `/api/files/avatars/x.jpg` for its own files, and full URLs for files hosted
 * elsewhere (e.g. cloud storage later).
 */
export function resolveFileUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  return /^https?:\/\//.test(url) ? url : `${API_HOST}${url.startsWith('/') ? '' : '/'}${url}`;
}
