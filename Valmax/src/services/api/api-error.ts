import { isAxiosError } from 'axios';

import type { ApiErrorBody } from './api.types';

/**
 * The one error every API call rejects with.
 *
 * @example
 * try {
 *   await getHealth();
 * } catch (error) {
 *   if (error instanceof ApiError && error.isNetworkError) showOfflineMessage();
 * }
 */
export class ApiError extends Error {
  constructor(
    /** HTTP status, or `null` when no response arrived (offline, timeout, wrong URL). */
    readonly status: number | null,
    /** Response body (the backend sends `{ error, message }`), or the axios message. */
    readonly data: unknown,
    readonly method: string,
    /** Request path without its query string, so tokens in URLs never reach logs. */
    readonly url: string,
  ) {
    super(`${method} ${url} failed${status === null ? ' (no response)' : ` with ${status}`}`);
    this.name = 'ApiError';
  }

  get isNetworkError() {
    return this.status === null;
  }

  /** The backend's machine-readable error code (`body.error`), if it sent one. */
  get code(): string | undefined {
    const body = this.data as Partial<ApiErrorBody> | null;
    return typeof body?.error === 'string' ? body.error : undefined;
  }

  /** Per-field validation messages (`validation_failed`), keyed by request field name. */
  get fieldErrors(): Record<string, string> {
    const body = this.data as Partial<ApiErrorBody> | null;
    return body?.fields ?? {};
  }
}

/** Turns whatever axios threw into an `ApiError`. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (isAxiosError(error)) {
    return new ApiError(
      error.response?.status ?? null,
      error.response?.data ?? error.message,
      error.config?.method?.toUpperCase() ?? 'REQUEST',
      error.config?.url?.split('?')[0] ?? '',
    );
  }
  return new ApiError(null, String(error), 'REQUEST', '');
}

/**
 * A message to show for a failed request: the server's own `message` when it gives one
 * for a client error (4xx), otherwise `fallback`.
 */
export function apiErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof ApiError) || error.status === null || error.status >= 500) {
    return fallback;
  }
  const body = error.data as Partial<ApiErrorBody> | null;
  return typeof body?.message === 'string' && body.message.trim() ? body.message : fallback;
}
