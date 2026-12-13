import type { HearingCheckApiResponse, HearingPhaseApi, HearingResultApiRequest } from './api.types';
import { deleteRequest, getRequest, postRequest } from './client';

/**
 * Hearing checks. `timeLimits: false` uses the dev-only endpoints (`/api/dev/tasks/hearing/...`, Developer menu),
 * which skip the daily windows and the cooldown.
 */
const base = (taskId: string, timeLimits: boolean) =>
  timeLimits ? `/tasks/hearing/${taskId}` : `/dev/tasks/hearing/${taskId}`;

/** `GET /api/tasks/hearing/{taskId}`: the check and my current cycle. 404 `task_not_found`. */
export const getHearingCheck = (taskId: string, timeLimits = true): Promise<HearingCheckApiResponse> =>
  getRequest<HearingCheckApiResponse>(base(taskId, timeLimits));

/**
 * `POST /api/tasks/hearing/{taskId}/before|after`: save a finished test (its score and the cycle's day) and get
 * its XP. Errors (409): `before_done`, `before_missing`, `cooldown`, `outside_window`, `already_completed`,
 * `task_unavailable`.
 */
export const submitHearingResult = (
  taskId: string,
  phase: HearingPhaseApi,
  result: HearingResultApiRequest,
  timeLimits = true,
): Promise<HearingCheckApiResponse> =>
  postRequest<HearingCheckApiResponse>(`${base(taskId, timeLimits)}/${phase === 'BEFORE' ? 'before' : 'after'}`, result);

/** Dev only: `DELETE /api/dev/tasks/hearing/{taskId}/me`: forget my tests of this cycle (XP stays). */
export const devResetHearingCheck = (taskId: string): Promise<HearingCheckApiResponse> =>
  deleteRequest<HearingCheckApiResponse>(`/dev/tasks/hearing/${taskId}/me`);
