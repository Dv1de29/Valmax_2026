import {
  type AxiosAdapter,
  type AxiosInstance,
  type AxiosRequestConfig,
  create,
  type InternalAxiosRequestConfig,
  isAxiosError,
} from 'axios';

import { type TokenStorage, tokenStorage } from '@/services/auth/token-storage';

import { toApiError } from './api-error';
import type { AuthApiResponse } from './api.types';
import { API_TIMEOUT, API_URL } from './config';
import { attachRequestLogger } from './request-logger';

export interface ApiRequestConfig extends AxiosRequestConfig {
  /** Don't attach the access token (public endpoints). */
  skipAuth?: boolean;
}

interface InternalConfig extends InternalAxiosRequestConfig {
  skipAuth?: boolean;
  /** Set after one refresh + retry, so a second 401 doesn't loop. */
  _retried?: boolean;
}

export interface ApiClientOptions {
  baseURL?: string;
  timeout?: number;
  storage?: TokenStorage;
  /** Swap the transport, e.g. a mock adapter in tests. */
  adapter?: AxiosAdapter;
}

/** Endpoints that never carry (or refresh) an access token. */
const PUBLIC_PATHS = new Set(['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout']);

function isPublicPath(url: string | undefined): boolean {
  return Boolean(url) && PUBLIC_PATHS.has(url!.split('?')[0].replace(/\/+$/, ''));
}

let sessionExpiredListener: (() => void) | null = null;

/**
 * Called when the session can't be refreshed (refresh token expired or revoked).
 * Tokens are already wiped; the listener resets app state so the Login screen shows.
 */
export function setSessionExpiredListener(listener: (() => void) | null): void {
  sessionExpiredListener = listener;
}

/**
 * Factory creating an axios instance that:
 * - points at the backend (`API_URL`) with a timeout
 * - attaches `Authorization: Bearer <access token>` from secure storage
 * - on a 401, refreshes the tokens once and retries; concurrent 401s share ONE refresh
 *   (the backend rotates refresh tokens, so two parallel refreshes would revoke each other)
 * - wipes the session and notifies `setSessionExpiredListener` when refreshing fails
 * - rejects every failure with an `ApiError`
 */
export function createApiClient(options: ApiClientOptions = {}): AxiosInstance {
  const storage = options.storage ?? tokenStorage;
  const baseConfig = {
    baseURL: options.baseURL ?? API_URL,
    timeout: options.timeout ?? API_TIMEOUT,
    adapter: options.adapter,
    headers: { Accept: 'application/json' },
  };
  const instance = create(baseConfig);
  // Bare client for `POST /auth/refresh`: no auth interceptors, so it can't recurse.
  const refreshClient = create(baseConfig);
  // First, so it logs the raw response before the auth/refresh handling below.
  attachRequestLogger(instance);
  attachRequestLogger(refreshClient);

  let inflightRefresh: Promise<string> | null = null;

  function refreshAccessToken(): Promise<string> {
    inflightRefresh ??= (async () => {
      try {
        const refreshToken = await storage.getRefreshToken();
        if (!refreshToken) throw new Error('No refresh token');
        const { data } = await refreshClient.post<AuthApiResponse>('/auth/refresh', { refreshToken });
        await storage.save({ accessToken: data.accessToken, refreshToken: data.refreshToken });
        return data.accessToken;
      } catch (error) {
        await storage.clear();
        sessionExpiredListener?.();
        throw error;
      } finally {
        inflightRefresh = null;
      }
    })();
    return inflightRefresh;
  }

  instance.interceptors.request.use(async (rawConfig) => {
    const config = rawConfig as InternalConfig;
    if (config.skipAuth || isPublicPath(config.url)) return config;
    const accessToken = await storage.getAccessToken();
    if (accessToken) config.headers.set('Authorization', `Bearer ${accessToken}`);
    return config;
  });

  instance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const config = isAxiosError(error) ? (error.config as InternalConfig | undefined) : undefined;
      const shouldRefresh =
        isAxiosError(error) &&
        error.response?.status === 401 &&
        config &&
        !config._retried &&
        !config.skipAuth &&
        !isPublicPath(config.url);

      if (shouldRefresh) {
        config._retried = true;
        try {
          // Another request may have refreshed already while this one was in flight.
          const sentToken = config.headers.get('Authorization');
          const latest = await storage.getAccessToken();
          const accessToken =
            latest && sentToken && sentToken !== `Bearer ${latest}` ? latest : await refreshAccessToken();
          config.headers.set('Authorization', `Bearer ${accessToken}`);
          return await instance.request(config);
        } catch (retryError) {
          return Promise.reject(toApiError(retryError));
        }
      }

      // Already logged by the request logger.
      return Promise.reject(toApiError(error));
    },
  );

  return instance;
}

/**
 * The app's shared axios client. Service files (`*.api.ts`) call the helpers
 * below, which resolve to the response body and reject with `ApiError`.
 */
const client = createApiClient();

/** Performs a typed `GET` request. */
export async function getRequest<T>(url: string, config?: ApiRequestConfig): Promise<T> {
  const response = await client.get<T>(url, config);
  return response.data;
}

/** Performs a typed `POST` request. */
export async function postRequest<T, D = unknown>(
  url: string,
  data?: D,
  config?: ApiRequestConfig,
): Promise<T> {
  const response = await client.post<T>(url, data, config);
  return response.data;
}

/** Performs a typed `PUT` request. */
export async function putRequest<T, D = unknown>(
  url: string,
  data?: D,
  config?: ApiRequestConfig,
): Promise<T> {
  const response = await client.put<T>(url, data, config);
  return response.data;
}

/** Performs a typed `PATCH` request. */
export async function patchRequest<T, D = unknown>(
  url: string,
  data?: D,
  config?: ApiRequestConfig,
): Promise<T> {
  const response = await client.patch<T>(url, data, config);
  return response.data;
}

/** Performs a typed `DELETE` request. */
export async function deleteRequest<T = void>(url: string, config?: ApiRequestConfig): Promise<T> {
  const response = await client.delete<T>(url, config);
  return response.data;
}
