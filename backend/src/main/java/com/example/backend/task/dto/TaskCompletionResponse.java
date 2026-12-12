package com.example.backend.task.dto;

import java.util.UUID;

import com.example.backend.task.TaskSession;
import com.example.backend.user.PlayerLevels;
import com.example.backend.user.User;

/**
 * A task the player just completed, for the success screen: from a QR scan, a staff-confirmed
 * activity, or the {@code TASK_COMPLETED} socket event.
 *
 * @param points     the task's base points
 * @param multiplier the player's squad multiplier when it was completed (1.0 without a squad)
 * @param xpEarned   {@code points × multiplier}, rounded
 * @param totalXp    the player's XP now
 * @param level      the player's level now
 */
public record TaskCompletionResponse(
        UUID sessionId, UUID taskId, String title, int points, double multiplier, int xpEarned, int totalXp, int level) {

    /** For a completed session; {@code player} is the one who got the XP. */
    public static TaskCompletionResponse of(TaskSession session, User player) {
        var task = session.getTask();
        return new TaskCompletionResponse(session.getId(), task.getId(), task.getTitle(), task.getPoints(),
                session.getMultiplierApplied() == null ? 1.0 : session.getMultiplierApplied(),
                session.getXpAwarded() == null ? 0 : session.getXpAwarded(),
                player.getXp(), PlayerLevels.levelFor(player.getXp()));
    }
}
