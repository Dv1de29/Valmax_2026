import { DEFAULT_MAP_MODEL, type MapModel } from '../data/pins';
import type {
  ClaimDropResponseDto,
  MapStateDto,
  SecretDropDto,
  SpawnDropRequestDto,
  TaskActionResponseDto,
  UnlockResponseDto,
  VerificationProofDto,
} from '../types';
import { ValmaxApiError, type ValmaxMapApi } from './apiTypes';
import { MockMapBackend } from './mockMapBackend';

// ================================================================= configuration
/** Spring Boot base URL (Android emulator → host machine is 10.0.2.2; use your LAN IP on a real device). */
export const API_BASE_URL = 'http://10.0.2.2:8080';
/** Local Demo Mode: the whole experience runs on an in-memory backend seeded from nibiru_pins.json. */
export const USE_MOCK_API = true;
/** When the real backend is unreachable (network error / timeout), transparently switch to Demo Mode. */
export const FALLBACK_TO_MOCK_ON_NETWORK_ERROR = true;
export const API_TIMEOUT_MS = 8000;
// =================================================================

export interface ValmaxApiOptions {
  baseUrl?: string;
  useMock?: boolean;
  fallbackToMock?: boolean;
  timeoutMs?: number;
  /** Return a bearer token (JWT) for the current attendee, or null. */
  getAuthToken?: () => Promise<string | null> | string | null;
  model?: MapModel;
}

/** fetch-based client for the Spring Boot backend. */
export class HttpValmaxMapApi implements ValmaxMapApi {
  readonly mode = 'http' as const;
  private readonly baseUrl: string;

  constructor(private readonly options: Required<Pick<ValmaxApiOptions, 'baseUrl' | 'timeoutMs'>> & Pick<ValmaxApiOptions, 'getAuthToken'>) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, '');
  }

  getMapState(): Promise<MapStateDto> {
    return this.request<MapStateDto>('GET', '/api/map/state');
  }

  unlockPin(pinId: string, proof: VerificationProofDto): Promise<UnlockResponseDto> {
    return this.request<UnlockResponseDto>('POST', `/api/map/unlock/${encodeURIComponent(pinId)}`, proof);
  }

  claimTask(taskId: string): Promise<TaskActionResponseDto> {
    return this.request<TaskActionResponseDto>('POST', `/api/tasks/${encodeURIComponent(taskId)}/claim`);
  }

  completeTask(taskId: string): Promise<TaskActionResponseDto> {
    return this.request<TaskActionResponseDto>('POST', `/api/tasks/${encodeURIComponent(taskId)}/complete`);
  }

  spawnDrop(request: SpawnDropRequestDto): Promise<SecretDropDto> {
    return this.request<SecretDropDto>('POST', '/api/drops/spawn', request);
  }

  claimDrop(dropId: string, proof: VerificationProofDto): Promise<ClaimDropResponseDto> {
    return this.request<ClaimDropResponseDto>('POST', `/api/drops/${encodeURIComponent(dropId)}/claim`, proof);
  }

  resetMapState(): Promise<MapStateDto> {
    return this.request<MapStateDto>('POST', '/api/map/reset');
  }

  private async request<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const token = this.options.getAuthToken ? await this.options.getAuthToken() : null;
    if (token) headers.Authorization = `Bearer ${token}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.options.timeoutMs);
    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
    } catch (e) {
      const aborted = e instanceof Error && e.name === 'AbortError';
      throw new ValmaxApiError(aborted ? 'Request timed out' : 'Network request failed', 0, true, e);
    } finally {
      clearTimeout(timer);
    }

    const text = await res.text();
    let json: unknown = null;
    if (text) {
      try {
        json = JSON.parse(text);
      } catch {
        json = text;
      }
    }
    if (!res.ok) {
      const msg =
        json && typeof json === 'object' && 'message' in json && typeof (json as { message: unknown }).message === 'string'
          ? (json as { message: string }).message
          : `HTTP ${res.status}`;
      throw new ValmaxApiError(msg, res.status, false, json);
    }
    return json as T;
  }
}

/** Uses the HTTP client and switches to the demo backend for good on the first network failure. */
class FallbackValmaxMapApi implements ValmaxMapApi {
  private useMock = false;

  constructor(private readonly http: HttpValmaxMapApi, private readonly mock: MockMapBackend) {}

  get mode(): 'mock' | 'http' {
    return this.useMock ? 'mock' : 'http';
  }

  getMapState = () => this.call((api) => api.getMapState());
  unlockPin = (pinId: string, proof: VerificationProofDto) => this.call((api) => api.unlockPin(pinId, proof));
  claimTask = (taskId: string) => this.call((api) => api.claimTask(taskId));
  completeTask = (taskId: string) => this.call((api) => api.completeTask(taskId));
  spawnDrop = (request: SpawnDropRequestDto) => this.call((api) => api.spawnDrop(request));
  claimDrop = (dropId: string, proof: VerificationProofDto) => this.call((api) => api.claimDrop(dropId, proof));
  resetMapState = () => this.call((api) => api.resetMapState());

  private async call<T>(fn: (api: ValmaxMapApi) => Promise<T>): Promise<T> {
    if (this.useMock) return fn(this.mock);
    try {
      return await fn(this.http);
    } catch (e) {
      if (e instanceof ValmaxApiError && e.isNetworkError) {
        this.useMock = true;
        console.warn('[valmax-map] Backend unreachable, switching to Local Demo Mode.', e.message);
        return fn(this.mock);
      }
      throw e;
    }
  }
}

export function createValmaxMapApi(options: ValmaxApiOptions = {}): ValmaxMapApi {
  const model = options.model ?? DEFAULT_MAP_MODEL;
  const useMock = options.useMock ?? USE_MOCK_API;
  if (useMock) return new MockMapBackend(model);
  const http = new HttpValmaxMapApi({
    baseUrl: options.baseUrl ?? API_BASE_URL,
    timeoutMs: options.timeoutMs ?? API_TIMEOUT_MS,
    getAuthToken: options.getAuthToken,
  });
  const fallback = options.fallbackToMock ?? FALLBACK_TO_MOCK_ON_NETWORK_ERROR;
  return fallback ? new FallbackValmaxMapApi(http, new MockMapBackend(model)) : http;
}

/** Shared client used by <ValmaxFestivalMap /> unless you pass your own `api` prop. */
export const valmaxMapApi: ValmaxMapApi = createValmaxMapApi();

export { ValmaxApiError, MockMapBackend };
export type { ValmaxMapApi };
