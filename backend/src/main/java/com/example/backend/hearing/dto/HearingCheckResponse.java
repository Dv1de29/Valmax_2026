package com.example.backend.hearing.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import com.example.backend.hearing.HearingPhase;
import com.example.backend.task.dto.TaskCompletionResponse;

/**
 * A hearing check and where I am in its current cycle (12:00 to 12:00, see {@code HearingSchedule}).
 *
 * @param points      XP for the "after" test (× squad multiplier), which completes the task for this cycle
 * @param baselineXp  XP for the "before" test
 * @param day         the cycle's day (the day its 12:00 start falls on)
 * @param timeLimits  whether the daily windows and the cooldown apply (false on the dev endpoints)
 * @param available   the test I can take right now, or {@code null}
 * @param waitReason  why I can't take one now, or {@code null} when {@code available} is set
 * @param nextOpensAt when the next test opens while waiting, else {@code null}
 * @param before      my "before" test this cycle, or {@code null}
 * @param after       my "after" test this cycle, or {@code null}
 * @param completion  the reward for this cycle, once the "after" test is done
 */
public record HearingCheckResponse(
        UUID taskId,
        String title,
        String description,
        int points,
        int baselineXp,
        LocalDate day,
        boolean timeLimits,
        HearingStep step,
        HearingPhase available,
        HearingWaitReason waitReason,
        Instant nextOpensAt,
        HearingResultResponse before,
        HearingResultResponse after,
        TaskCompletionResponse completion) {
}
