import { type AxiosInstance, type InternalAxiosRequestConfig, isAxiosError } from 'axios';

/** Logs only in development builds; release builds stay silent. */
const isEnabled = typeof __DEV__ !== 'undefined' && __DEV__;

interface TimedConfig extends InternalAxiosRequestConfig {
  _startedAt?: number;
}

function describe(config: TimedConfig | undefined) {
  const method = (config?.method ?? 'request').toUpperCase();
  const path = config?.url?.split('?')[0] ?? '?';
  const elapsed = config?._startedAt !== undefined ? ` (${Date.now() - config._startedAt} ms)` : '';
  return { method, path, elapsed };
}

/** Backend error code from an `{ error, message }` body, if any. */
function errorCode(data: unknown): string {
  const code = (data as { error?: unknown } | null)?.error;
  return typeof code === 'string' ? ` ${code}` : '';
}

/**
 * Prints one line per request to the Metro terminal (where `npx expo start` runs):
 *
 *     [REQUEST/ GET]: /users/me Status: 200 (84 ms)
 *     [REQUEST/ POST]: /auth/login Status: 401 invalid_credentials (112 ms)
 *     [REQUEST/ GET]: /users/me Status: NO RESPONSE timeout (15002 ms)
 *
 * Attach it before the other interceptors so it sees the raw response (a 401 that gets
 * refreshed shows up, then the retried request on its own line).
 */
export function attachRequestLogger(instance: AxiosInstance): void {
  if (!isEnabled) return;

  instance.interceptors.request.use((config) => {
    (config as TimedConfig)._startedAt = Date.now();
    return config;
  });

  instance.interceptors.response.use(
    (response) => {
      const { method, path, elapsed } = describe(response.config as TimedConfig);
      console.log(`[REQUEST/ ${method}]: ${path} Status: ${response.status}${elapsed}`);
      return response;
    },
    (error: unknown) => {
      if (isAxiosError(error)) {
        const { method, path, elapsed } = describe(error.config as TimedConfig | undefined);
        const status = error.response
          ? `${error.response.status}${errorCode(error.response.data)}`
          : `NO RESPONSE ${error.code === 'ECONNABORTED' ? 'timeout' : (error.code ?? error.message)}`;
        console.log(`[REQUEST/ ${method}]: ${path} Status: ${status}${elapsed}`);
      }
      return Promise.reject(error);
    },
  );
}
