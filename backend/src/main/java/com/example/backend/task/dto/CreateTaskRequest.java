package com.example.backend.task.dto;

import java.time.Instant;
import java.util.UUID;

import com.example.backend.task.TaskType;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** {@code POST /api/tasks} (ADMIN only). */
public record CreateTaskRequest(
        @NotNull(message = "Task type is required.") TaskType type,
        @NotBlank(message = "Title is required.") @Size(max = 120, message = "Title must be at most 120 characters.") String title,
        @Size(max = 2000, message = "Description must be at most 2000 characters.") String description,
        @Min(value = 0, message = "Points must be 0 or greater.") int points,
        UUID organizationId,
        UUID locationId,
        @Min(value = 1, message = "Minimum participants must be at least 1.") Integer minParticipants,
        @Min(value = 1, message = "Maximum participants must be at least 1.") Integer maxParticipants,
        Instant startsAt,
        Instant endsAt,
        Boolean active) {
}

