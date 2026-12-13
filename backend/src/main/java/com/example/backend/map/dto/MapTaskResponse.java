package com.example.backend.map.dto;

import java.util.UUID;

import com.example.backend.task.TaskType;

/**
 * A task on a map pin, with my status. It's done through its own flow: a {@code QR_CODE} task by scanning
 * its QR, an {@code ACTIVITY} by showing my activity QR to staff.
 *
 * @param kind   {@code QR_CODE} or {@code ACTIVITY}
 * @param points the task's XP before any squad bonus
 * @param status {@code AVAILABLE}, {@code IN_PROGRESS} (an activity QR was issued, waiting for staff) or {@code COMPLETED}
 */
public record MapTaskResponse(
        UUID taskId, Kind kind, String pinId, String title, String description, int points, Status status) {

    /** Which flow does the task: scanning its QR, or showing my activity QR to staff. */
    public enum Kind {
        QR_CODE,
        ACTIVITY;

        /** The kind for a task on the map; only QR tasks and activities are placed there. */
        public static Kind of(TaskType type) {
            return switch (type) {
                case QR_CODE -> QR_CODE;
                case ACTIVITY -> ACTIVITY;
                default -> throw new IllegalArgumentException("Not a map task: " + type);
            };
        }
    }

    public enum Status {
        AVAILABLE,
        IN_PROGRESS,
        COMPLETED
    }
}
