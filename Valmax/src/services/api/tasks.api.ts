import type {
  ActivityClaimApiResponse,
  ActivityClaimPreviewApiResponse,
  ActivityConfirmationApiResponse,
  ActivitySessionApiResponse,
  ActivityTaskApiResponse,
  CompleteQrTaskPayload,
  QrTaskCodeApiResponse,
  TaskCompletionApiResponse,
} from './api.types';
import { getRequest, postRequest } from './client';

/**
 * `POST /api/tasks/qr/complete` — I scanned a task's QR code: complete it and get its XP.
 * Errors: 404 `qr_task_not_found`, 409 `task_unavailable` or `already_completed`.
 */
export const completeQrTask = (token: string): Promise<TaskCompletionApiResponse> =>
  postRequest<TaskCompletionApiResponse, CompleteQrTaskPayload>('/tasks/qr/complete', { token });

/**
 * `GET /api/dev/tasks/qr/codes` — every QR task with its code, for any signed-in user. Dev backends only
 * (`app.dev-seed.enabled`); production has no such path (404), since the codes complete the tasks.
 */
export const getDevQrCodes = (): Promise<QrTaskCodeApiResponse[]> => getRequest<QrTaskCodeApiResponse[]>('/dev/tasks/qr/codes');

/** `GET /api/tasks/activities` — activities I can start now. */
export const getActivities = (): Promise<ActivityTaskApiResponse[]> =>
  getRequest<ActivityTaskApiResponse[]>('/tasks/activities');

/**
 * `POST /api/tasks/activities/{taskId}/start` — start (or resume) an activity and get a fresh 15-minute QR code.
 * Errors: 404 `task_not_found`, 409 `task_unavailable` or `already_completed`.
 */
export const startActivity = (taskId: string): Promise<ActivityClaimApiResponse> =>
  postRequest<ActivityClaimApiResponse>(`/tasks/activities/${taskId}/start`);

/** `GET /api/tasks/activities/sessions/{id}` — my attempt's status, with the reward once completed. */
export const getActivitySession = (sessionId: string): Promise<ActivitySessionApiResponse> =>
  getRequest<ActivitySessionApiResponse>(`/tasks/activities/sessions/${sessionId}`);

/**
 * `GET /api/tasks/activities/claims/{code}` — staff: who and which activity a scanned QR is.
 * Errors: 404 `claim_not_found`, 409 `claim_expired`, 403 `not_task_staff` or `cannot_confirm_own_task`.
 */
export const getActivityClaim = (code: string): Promise<ActivityClaimPreviewApiResponse> =>
  getRequest<ActivityClaimPreviewApiResponse>(`/tasks/activities/claims/${code}`);

/** `POST /api/tasks/activities/claims/{code}/confirm` — staff: confirm it; the player's app is notified. Same errors. */
export const confirmActivityClaim = (code: string): Promise<ActivityConfirmationApiResponse> =>
  postRequest<ActivityConfirmationApiResponse>(`/tasks/activities/claims/${code}/confirm`);

