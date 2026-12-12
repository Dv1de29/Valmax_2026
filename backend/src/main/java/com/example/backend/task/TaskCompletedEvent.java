package com.example.backend.task;

import java.util.UUID;

import com.example.backend.task.dto.TaskCompletionResponse;

/** Published when a player's task session is completed; delivered to their app after commit. */
public record TaskCompletedEvent(UUID userId, TaskCompletionResponse result) {
}
