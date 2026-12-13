import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Where the Spring Boot backend (`backend/`) is. First match wins:
 * 1. `EXPO_PUBLIC_API_URL` (host only, no `/api`) in `.env.local`. Restart Metro after changing it.
 * 2. In development on a phone or emulator: the computer the app was loaded from (the Metro
 *    dev server's host), port 8080. The backend usually runs on that same laptop, so this keeps
 *    working when the laptop changes Wi-Fi network and gets a new IP.
 * 3. Android emulator: `http://10.0.2.2:8080`; iOS simulator / web: `http://localhost:8080`.
 */
const API_PREFIX = '/api';
const BACKEND_PORT = 8080;
const HOST_FALLBACK_ANDROID = `http://10.0.2.2:${BACKEND_PORT}`;
const HOST_FALLBACK_LOCAL = `http://localhost:${BACKEND_PORT}`;

/** `http://<dev server host>:8080` in a native dev build, e.g. from `hostUri` `10.141.167.203:8081`; else null. */
function devServerBackend(): string | null {
  if (!__DEV__ || Platform.OS === 'web') return null;
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return host ? `http://${host}:${BACKEND_PORT}` : null;
}

/** Backend origin without a trailing slash, e.g. `http://192.168.1.20:8080`. */
export const API_HOST =
  process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '') ||
  devServerBackend() ||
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
