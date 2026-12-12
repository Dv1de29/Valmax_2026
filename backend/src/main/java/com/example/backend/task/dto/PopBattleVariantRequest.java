package com.example.backend.task.dto;

import com.example.backend.task.PopBattleTask;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Body of {@code POST /api/tasks/pop-battles} and {@code PUT /api/tasks/pop-battles/{id}}: a pop-battle
 * variant an organization runs.
 *
 * @param active {@code null} keeps it as it is (new variants start active)
 */
public record PopBattleVariantRequest(
        @NotBlank(message = "Give the battle a name.") @Size(max = 120, message = "Use at most 120 characters.") String title,
        @Size(max = 2000, message = "Use at most 2000 characters.") String description,
        @Min(value = PopBattleTask.MIN_TARGET_TAPS, message = "At least 5 taps.")
        @Max(value = PopBattleTask.MAX_TARGET_TAPS, message = "At most 1000 taps.") int targetTaps,
        @Min(value = PopBattleTask.MIN_DURATION_SECONDS, message = "At least 5 seconds.")
        @Max(value = PopBattleTask.MAX_DURATION_SECONDS, message = "At most 120 seconds.") int durationSeconds,
        @Min(value = 0, message = "Points can't be negative.") @Max(value = 10_000, message = "At most 10000 points.") int points,
        Boolean active) {
}
