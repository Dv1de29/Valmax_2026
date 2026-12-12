import { type AxiosAdapter, type AxiosInstance, type AxiosRequestConfig, create } from 'axios';

import { toApiError } from './api-error';
import { API_TIMEOUT, API_URL } from './config';

export type ApiRequestConfig = AxiosRequestConfig;

export interface ApiClientOptions {
  baseURL?: string;
  timeout?: number;
  /** Swap the transport, e.g. a mock adapter in tests. */
  adapter?: AxiosAdapter;
}

/**
 * Factory creating an axios instance that:
 * - points at the backend (`API_URL`) with a timeout
 * - rejects every failure with an `ApiError`
 *
 * Auth goes here when the backend gets it: a request interceptor that attaches
 * `Authorization: Bearer <token>`, and a response interceptor that refreshes on 401.
 */
export function createApiClient(options: ApiClientOptions = {}): AxiosInstance {
  const instance = create({
    baseURL: options.baseURL ?? API_URL,
    timeout: options.timeout ?? API_TIMEOUT,
    adapter: options.adapter,
    headers: { Accept: 'application/json' },
  });

  instance.interceptors.response.use(
    (response) => response,
    (error) => {
      const apiError = toApiError(error);
      if (typeof __DEV__ !== 'undefined' && __DEV__) {
        console.log(`[api] ${apiError.message}`, apiError.data);
      }
      return Promise.reject(apiError);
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
