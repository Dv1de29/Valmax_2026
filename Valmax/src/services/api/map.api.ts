import type { MapLocationApiResponse } from './api.types';
import { getRequest } from './client';

/** `GET /api/map/locations` — every place on the festival map (the map's pins), by name. */
export const getMapLocations = (): Promise<MapLocationApiResponse[]> =>
  getRequest<MapLocationApiResponse[]>('/map/locations');
