package com.example.backend.task.dto;

import java.time.Instant;
import java.util.UUID;

import com.example.backend.task.Task;
import com.example.backend.task.TaskType;

/** Public/admin representation of a {@link Task}. */
public record TaskResponse(
        UUID id,
        TaskType type,
        String title,
        String description,
        int points,
        UUID organizationId,
        String organizationName,
        UUID locationId,
        int minParticipants,
        int maxParticipants,
        Instant startsAt,
        Instant endsAt,
        boolean active,
        Instant createdAt,
        Instant updatedAt,
        long version) {

    public static TaskResponse from(Task task) {
        return new TaskResponse(
                task.getId(),
                task.getType(),
                task.getTitle(),
                task.getDescription(),
                task.getPoints(),
                task.getOrganization().getId(),
                task.getOrganization().getName(),
                task.getLocation() != null ? task.getLocation().getId() : null,
                task.getMinParticipants(),
                task.getMaxParticipants(),
                task.getStartsAt(),
                task.getEndsAt(),
                task.isActive(),
                task.getCreatedAt(),
                task.getUpdatedAt(),
                task.getVersion());
    }
}
