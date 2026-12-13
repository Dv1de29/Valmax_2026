package com.example.backend.quest.dto;

import java.time.Instant;
import java.util.UUID;

import com.example.backend.task.TaskDifficulty;
import com.example.backend.task.TaskType;

/**
 * One quest on my board (any playable kind of task).
 *
 * @param title          {@code null} for a secret quest I haven't completed yet
 * @param description    {@code null} for an undiscovered secret quest (or when the task has none)
 * @param hint           where to look, for an undiscovered secret quest; otherwise {@code null}
 * @param sponsorName    the presenting brand when the task's organization is a sponsor, else {@code null}
 * @param pinId          the map pin it happens at ({@code MapLocation.pinCode}), or {@code null} if anywhere
 * @param social         needs other players (pop battles, group tasks)
 * @param startsAt       when it opens; for a locked hearing check, when its next cycle opens
 * @param lockReason     set only when {@code status} is {@code LOCKED}
 * @param sessionId      my waiting attempt when {@code IN_PROGRESS}
 * @param xpEarned       what I got when {@code COMPLETED}
 * @param targetTaps     pop battles only, like {@code durationSeconds}
 */
public record QuestResponse(
        UUID taskId,
        TaskType type,
        String title,
        String description,
        String hint,
        int points,
        TaskDifficulty difficulty,
        Integer estimatedMinutes,
        boolean featured,
        boolean secret,
        boolean social,
        String organizationName,
        String sponsorName,
        String locationName,
        String pinId,
        Instant startsAt,
        Instant endsAt,
        QuestStatus status,
        QuestLockReason lockReason,
        UUID sessionId,
        Integer xpEarned,
        Instant completedAt,
        Integer targetTaps,
        Integer durationSeconds) {
}
