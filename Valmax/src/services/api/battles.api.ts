import type {
  PopBattleAllowanceApiResponse,
  PopBattleApiResponse,
  PopBattleHostApiResponse,
  PopBattleVariantApiResponse,
} from './api.types';
import { deleteRequest, getRequest, postRequest } from './client';

/** `GET /api/tasks/pop-battles` — pop-battle variants I can host now. */
export const getPopBattleVariants = (): Promise<PopBattleVariantApiResponse[]> =>
  getRequest<PopBattleVariantApiResponse[]>('/tasks/pop-battles');

/** `GET /api/battles/pop/allowance` — battles played today of the daily 3. */
export const getPopBattleAllowance = (): Promise<PopBattleAllowanceApiResponse> =>
  getRequest<PopBattleAllowanceApiResponse>('/battles/pop/allowance');

/**
 * `POST /api/battles/pop` — host a battle of a variant and get its 2-minute join QR (hosting again gives a
 * fresh code). Errors: 409 `daily_limit_reached`, `already_in_battle`, `task_unavailable`; 404 `task_not_found`.
 */
export const hostPopBattle = (taskId: string): Promise<PopBattleHostApiResponse> =>
  postRequest<PopBattleHostApiResponse>('/battles/pop', { taskId });

/**
 * `POST /api/battles/pop/join` — I scanned the host's QR: the battle starts for both of us. Errors: 404
 * `battle_not_found`; 409 `join_expired`, `cannot_join_own_battle`, `already_in_battle`, `daily_limit_reached`,
 * `host_daily_limit_reached`.
 */
export const joinPopBattle = (code: string): Promise<PopBattleApiResponse> =>
  postRequest<PopBattleApiResponse>('/battles/pop/join', { code });

/** `GET /api/battles/pop/{id}` — one of my battles (decided on read once its time is up). */
export const getPopBattle = (battleId: string): Promise<PopBattleApiResponse> =>
  getRequest<PopBattleApiResponse>(`/battles/pop/${battleId}`);

/** `POST /api/battles/pop/{id}/taps` — my running total (not the taps since the last report). */
export const reportPopBattleTaps = (battleId: string, count: number): Promise<PopBattleApiResponse> =>
  postRequest<PopBattleApiResponse>(`/battles/pop/${battleId}/taps`, { count });

/** `DELETE /api/battles/pop/{id}` — the host stops waiting for an opponent. */
export const cancelPopBattle = (battleId: string): Promise<void> => deleteRequest(`/battles/pop/${battleId}`);
