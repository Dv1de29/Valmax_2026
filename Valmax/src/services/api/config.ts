import { Platform } from 'react-native';

/**
 * Base URL of the Spring Boot API (`backend/`), including the `/api` prefix, without a trailing slash.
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

/** Resolves the API base URL from `EXPO_PUBLIC_API_URL` or platform defaults. */
function resolveApiUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');
  const host = configured || (Platform.OS === 'android' ? HOST_FALLBACK_ANDROID : HOST_FALLBACK_LOCAL);
  return `${host}${API_PREFIX}`;
}

export const API_URL = resolveApiUrl();

/** Give up on a request after this long (ms). */
export const API_TIMEOUT = 15_000;
