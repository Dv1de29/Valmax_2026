import type {
  MapDropApiResponse,
  MapDropClaimApiResponse,
  MapLocationApiResponse,
  MapStateApiResponse,
  MapUnlockApiResponse,
} from './api.types';
import { deleteRequest, getRequest, postRequest } from './client';

/** `GET /api/map/locations` — every place on the festival map (the map's pins), by name. */
export const getMapLocations = (): Promise<MapLocationApiResponse[]> =>
  getRequest<MapLocationApiResponse[]>('/map/locations');

/** `GET /api/map/state` — my unlocked places, my pin XP and the tasks on pins. */
export const getMapState = (): Promise<MapStateApiResponse> => getRequest<MapStateApiResponse>('/map/state');

/**
 * `POST /api/map/unlock/{pinId}` — I walked up to this place: pays its pin XP (into my real XP) the first time.
 * `method`: `GEOFENCE` (real GPS) or `DEMO` (simulated walk). 404 `pin_not_found`.
 */
export const unlockMapPin = (pinId: string, method: 'GEOFENCE' | 'DEMO'): Promise<MapUnlockApiResponse> =>
  postRequest<MapUnlockApiResponse>(`/map/unlock/${encodeURIComponent(pinId)}`, { method });

/** `DELETE /api/dev/map/unlocks` — dev only: forget my unlocked places (XP already earned stays). */
export const resetMapUnlocks = (): Promise<MapStateApiResponse> => deleteRequest<MapStateApiResponse>('/dev/map/unlocks');

/**
 * `POST /api/map/drops/{id}/claim` — I walked up to a hidden package; the first player there gets its XP.
 * Errors: 404 `drop_not_found`, 409 `drop_taken`, 409 `drop_expired`.
 */
export const claimMapDrop = (dropId: string, method: 'GEOFENCE' | 'DEMO'): Promise<MapDropClaimApiResponse> =>
  postRequest<MapDropClaimApiResponse>(`/map/drops/${dropId}/claim`, { method });

export interface SpawnMapDropRequest {
  reason?: 'BOTTLENECK' | 'ORGANIZER';
  /** The crowded place: the package goes to the free spot furthest from it. */
  sourcePinId?: string;
}

/** `POST /api/map/drops` — organizers hide a crowd-control package. 403 `not_in_organization`, 409 `no_free_spot`. */
export const spawnMapDrop = (request: SpawnMapDropRequest): Promise<MapDropApiResponse> =>
  postRequest<MapDropApiResponse>('/map/drops', request);

/** `POST /api/dev/map/drops` — dev only, any signed-in tester (the map's demo drawer). */
export const devSpawnMapDrop = (request: SpawnMapDropRequest): Promise<MapDropApiResponse> =>
  postRequest<MapDropApiResponse>('/dev/map/drops', request);
