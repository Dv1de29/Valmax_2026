package com.example.backend.task.dto;

import java.util.UUID;

import com.example.backend.task.PopBattleTask;

/** A pop-battle variant: first to {@code targetTaps}, or most taps in {@code durationSeconds}, wins {@code points}. */
public record PopBattleVariantResponse(
        UUID taskId, String title, String description, int targetTaps, int durationSeconds, int points,
        boolean active, String organizationName) {

    public static PopBattleVariantResponse from(PopBattleTask task) {
        return new PopBattleVariantResponse(task.getId(), task.getTitle(), task.getDescription(), task.getTargetTaps(),
                task.getDurationSeconds(), task.getPoints(), task.isActive(), task.getOrganization().getName());
    }
}
