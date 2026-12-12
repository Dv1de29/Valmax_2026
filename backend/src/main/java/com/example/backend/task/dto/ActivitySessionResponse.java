package com.example.backend.task.dto;

import java.time.Instant;
import java.util.UUID;

import com.example.backend.task.TaskSessionStatus;

/**
 * Where my started activity stands. The waiting screen re-checks it after the socket reconnects or the
 * app returns to the foreground, in case the {@code TASK_COMPLETED} event was missed.
 *
 * @param claimExpiresAt when my QR stops working; {@code null} once completed
 * @param result         the reward, once {@code status} is {@code COMPLETED}; else {@code null}
 */
public record ActivitySessionResponse(
        UUID sessionId, UUID taskId, String title, TaskSessionStatus status, Instant claimExpiresAt,
        TaskCompletionResponse result) {
}
