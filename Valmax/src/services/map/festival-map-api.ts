import {
  type ClaimDropResponseDto,
  type FestivalTaskDto,
  type MapStateDto,
  type SecretDropDto,
  type SpawnDropRequestDto,
  type TaskActionResponseDto,
  type TaskStatus,
  type UnlockResponseDto,
  ValmaxApiError,
  type ValmaxMapApi,
  type VerificationProofDto,
} from '@/modules/valmax-map';
import type { MapDropApiResponse, MapTaskApiResponse } from '@/services/api/api.types';
import {
  claimMapDrop,
  devSpawnMapDrop,
  getMapState,
  resetMapUnlocks,
  spawnMapDrop,
  unlockMapPin,
} from '@/services/api/map.api';

/** What a map task's id points to: `qr:<uuid>` or `activity:<uuid>`. */
export interface MapTaskRef {
  kind: MapTaskApiResponse['kind'];
  taskId: string;
}

const ID_PREFIX: Record<MapTaskApiResponse['kind'], string> = { QR_CODE: 'qr', ACTIVITY: 'activity' };

/** Reads a map task id made by this adapter; `null` for anything else (e.g. demo quests). */
export function parseMapTaskId(id: string): MapTaskRef | null {
  const [prefix, taskId] = id.split(':');
  if (!taskId) return null;
  if (prefix === ID_PREFIX.QR_CODE) return { kind: 'QR_CODE', taskId };
  if (prefix === ID_PREFIX.ACTIVITY) return { kind: 'ACTIVITY', taskId };
  return null;
}

const STATUS: Record<MapTaskApiResponse['status'], TaskStatus> = {
  AVAILABLE: 'AVAILABLE',
  IN_PROGRESS: 'CLAIMED',
  COMPLETED: 'COMPLETED',
};

/** The button on the task's card (none once completed): how the player does it in the app. */
function actionLabel(task: MapTaskApiResponse): string | undefined {
  if (task.status === 'COMPLETED') return undefined;
  if (task.kind === 'QR_CODE') return 'SCAN QR';
  return task.status === 'IN_PROGRESS' ? 'MY QR' : 'SHOW MY QR';
}

function toFestivalTask(task: MapTaskApiResponse): FestivalTaskDto {
  return {
    id: `${ID_PREFIX[task.kind]}:${task.taskId}`,
    pinId: task.pinId,
    title: task.title,
    description: task.description ?? '',
    type: task.kind === 'QR_CODE' ? 'CHECK_IN' : 'PLAY',
    xp: task.points,
    status: STATUS[task.status],
    actionLabel: actionLabel(task),
  };
}

/** The backend's package is already shaped like the module's `SecretDropDto`. */
const toSecretDrop = (drop: MapDropApiResponse): SecretDropDto => drop;

/**
 * The festival map's data for a signed-in player (pass it as `<ValmaxFestivalMap api>`), all from the backend:
 * - **Unlocked places and pin XP** (`/api/map/state`, `/api/map/unlock/{pinId}`): walking up to a place pays real
 *   XP, once.
 * - **Hidden packages**: one shared set; walking up to one collects it if nobody was faster, for real XP.
 *   The demo drawer's crowd bottleneck hides one (the dev endpoint in dev builds, the organizer one otherwise).
 * - **Tasks on pins**: the backend's QR tasks and activities with a place, with my status. They're done in the
 *   app's own flows (`onOpenTask`), so `claimTask` / `completeTask` refuse; their XP never goes through the map.
 *
 * The map's XP counter = pin XP + package XP (map XP). Task XP isn't in it.
 */
export class FestivalMapApi implements ValmaxMapApi {
  readonly mode = 'http' as const;
  private pinXp = 0;
  private packageXp = 0;

  async getMapState(): Promise<MapStateDto> {
    const server = await getMapState();
    this.pinXp = server.pinXp;
    this.packageXp = server.packageXp;
    return {
      totalXp: this.mapXp(),
      unlockedPinIds: server.unlockedPinIds,
      tasks: server.tasks.map(toFestivalTask),
      drops: server.drops.map(toSecretDrop),
    };
  }

  async unlockPin(pinId: string, proof: VerificationProofDto): Promise<UnlockResponseDto> {
    const unlocked = await unlockMapPin(pinId, proof.method);
    this.pinXp = unlocked.pinXp;
    return { pinId: unlocked.pinId, unlockedPinIds: unlocked.unlockedPinIds, xpAwarded: unlocked.xpAwarded, totalXp: this.mapXp() };
  }

  async claimDrop(dropId: string, proof: VerificationProofDto): Promise<ClaimDropResponseDto> {
    const claimed = await claimMapDrop(dropId, proof.method);
    this.packageXp = claimed.packageXp;
    return { drop: toSecretDrop(claimed.drop), xpAwarded: claimed.xpAwarded, totalXp: this.mapXp() };
  }

  async spawnDrop(request: SpawnDropRequestDto): Promise<SecretDropDto> {
    const reason = request.reason === 'SEED' ? undefined : request.reason;
    const spawn = __DEV__ ? devSpawnMapDrop : spawnMapDrop;
    return toSecretDrop(await spawn({ reason, sourcePinId: request.sourcePinId }));
  }

  claimTask(): Promise<TaskActionResponseDto> {
    return Promise.reject(new ValmaxApiError('Open the task to do it', 409));
  }

  completeTask(): Promise<TaskActionResponseDto> {
    return Promise.reject(new ValmaxApiError('Open the task to do it', 409));
  }

  /** Reset Fog (dev): forgets my unlocked places on the server (XP stays). Packages are shared, so they stay. */
  async resetMapState(): Promise<MapStateDto> {
    if (__DEV__) await resetMapUnlocks();
    return this.getMapState();
  }

  private mapXp(): number {
    return this.pinXp + this.packageXp;
  }
}
