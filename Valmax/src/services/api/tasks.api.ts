import type { CompleteQrTaskPayload, QrTaskCodeApiResponse, QrTaskCompletionApiResponse } from './api.types';
import { getRequest, postRequest } from './client';

/**
 * `POST /api/tasks/qr/complete` — I scanned a task's QR code: complete it and get its XP.
 * Errors: 404 `qr_task_not_found`, 409 `task_unavailable` or `already_completed`.
 */
export const completeQrTask = (token: string): Promise<QrTaskCompletionApiResponse> =>
  postRequest<QrTaskCompletionApiResponse, CompleteQrTaskPayload>('/tasks/qr/complete', { token });

/**
 * `GET /api/dev/tasks/qr/codes` — every QR task with its code, for any signed-in user. Dev backends only
 * (`app.dev-seed.enabled`); production has no such path (404), since the codes complete the tasks.
 */
export const getDevQrCodes = (): Promise<QrTaskCodeApiResponse[]> => getRequest<QrTaskCodeApiResponse[]>('/dev/tasks/qr/codes');
