package com.example.backend.task.dto;

import java.util.UUID;

import com.example.backend.task.ActivityTask;

/** An activity a player can start: what it is, its points and who runs (and confirms) it. */
public record ActivityTaskResponse(UUID taskId, String title, String description, int points, String organizationName) {

    public static ActivityTaskResponse from(ActivityTask task) {
        return new ActivityTaskResponse(task.getId(), task.getTitle(), task.getDescription(), task.getPoints(),
                task.getOrganization().getName());
    }
}
