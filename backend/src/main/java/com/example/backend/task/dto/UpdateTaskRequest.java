package com.example.backend.task.dto;

import java.time.Instant;
import java.util.UUID;

import com.example.backend.task.TaskDifficulty;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

/**
 * {@code PATCH /api/tasks/{taskId}} (ADMIN only). Only non-null fields are updated. A non-blank
 * {@code sponsorName} moves the task under that sponsor organization (created if missing).
 */
public record UpdateTaskRequest(
        @Size(max = 120, message = "Title must be at most 120 characters.") String title,
        @Size(max = 2000, message = "Description must be at most 2000 characters.") String description,
        @Min(value = 0, message = "Points must be 0 or greater.") Integer points,
        UUID locationId,
        @Min(value = 1, message = "Minimum participants must be at least 1.") Integer minParticipants,
        @Min(value = 1, message = "Maximum participants must be at least 1.") Integer maxParticipants,
        Instant startsAt,
        Instant endsAt,
        Boolean active,
        Boolean featured,
        Boolean secret,
        TaskDifficulty difficulty,
        @Min(value = 1, message = "Estimated minutes must be at least 1.") Integer estimatedMinutes,
        @Size(max = 80, message = "Sponsor name must be at most 80 characters.") String sponsorName) {
}

