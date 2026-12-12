import type {
  ClaimDropResponseDto,
  MapStateDto,
  SecretDropDto,
  SpawnDropRequestDto,
  TaskActionResponseDto,
  UnlockResponseDto,
  VerificationProofDto,
} from '../types';

/** Contract implemented by the HTTP client (Spring Boot) and by the in-memory demo backend. */
export interface ValmaxMapApi {
  readonly mode: 'mock' | 'http';
  /** GET /api/map/state */
  getMapState(): Promise<MapStateDto>;
  /** POST /api/map/unlock/{pinId} */
  unlockPin(pinId: string, proof: VerificationProofDto): Promise<UnlockResponseDto>;
  /** POST /api/tasks/{taskId}/claim */
  claimTask(taskId: string): Promise<TaskActionResponseDto>;
  /** POST /api/tasks/{taskId}/complete */
  completeTask(taskId: string): Promise<TaskActionResponseDto>;
  /** POST /api/drops/spawn */
  spawnDrop(request: SpawnDropRequestDto): Promise<SecretDropDto>;
  /** POST /api/drops/{dropId}/claim */
  claimDrop(dropId: string, proof: VerificationProofDto): Promise<ClaimDropResponseDto>;
  /** POST /api/map/reset (optional, demo/organizer only) */
  resetMapState(): Promise<MapStateDto>;
}

export class ValmaxApiError extends Error {
  constructor(
    message: string,
    readonly status: number = 0,
    readonly isNetworkError: boolean = false,
    readonly body?: unknown,
  ) {
    super(message);
    this.name = 'ValmaxApiError';
  }
}
