import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Where the Spring Boot backend (`backend/`) is.
 *
 * Resolution order:
 * 1. `EXPO_PUBLIC_API_URL` (host only, no `/api`) in `.env.local` — always wins if set.
 * 2. In dev on a physical phone (Expo Go / dev build), the IP of the machine serving Metro
 *    (`Constants.expoConfig.hostUri`) on port 8080 — works automatically on Wi-Fi and phone hotspots.
 * 3. Local fallbacks: `http://10.0.2.2:8080` (Android emulator), `http://localhost:8080` (iOS/web).
 *
 * Restart Metro after changing `.env.local`.
 */
const API_PREFIX = '/api';
const DEFAULT_BACKEND_PORT = '8080';
const HOST_FALLBACK_ANDROID = `http://10.0.2.2:${DEFAULT_BACKEND_PORT}`;
const HOST_FALLBACK_LOCAL = `http://localhost:${DEFAULT_BACKEND_PORT}`;

function getDevMachineHost(): string | null {
  if (!__DEV__ || Platform.OS === 'web') return null;
  const hostUri = Constants.expoConfig?.hostUri;
  if (!hostUri) return null;
  const host = hostUri.split(':')[0]?.trim();
  if (!host || host === 'localhost' || host === '127.0.0.1' || host.endsWith('.exp.direct')) {
    return null;
  }
  return `http://${host}:${DEFAULT_BACKEND_PORT}`;
}

/** Backend origin without a trailing slash, e.g. `http://192.168.1.20:8080`. */
export const API_HOST =
  process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '') ||
  getDevMachineHost() ||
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
