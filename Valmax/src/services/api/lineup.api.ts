import type { LineupApiResponse, LineupArtistApiResponse } from './api.types';
import { deleteRequest, getRequest, putRequest } from './client';

/** `GET /api/lineup` — every set in time order, with which ones I saved. */
export const getLineup = (): Promise<LineupApiResponse> => getRequest<LineupApiResponse>('/lineup');

/** `PUT /api/lineup/{id}/save` — save a set ("Save set"). Saving twice is fine. */
export const saveSet = (artistId: string): Promise<LineupArtistApiResponse> =>
  putRequest<LineupArtistApiResponse>(`/lineup/${artistId}/save`);

/** `DELETE /api/lineup/{id}/save` — un-save a set. */
export const unsaveSet = (artistId: string): Promise<LineupArtistApiResponse> =>
  deleteRequest<LineupArtistApiResponse>(`/lineup/${artistId}/save`);
