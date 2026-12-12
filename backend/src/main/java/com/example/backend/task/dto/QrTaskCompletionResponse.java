package com.example.backend.task.dto;

import java.util.UUID;

/**
 * A QR task the player just completed, for the success screen.
 *
 * @param points     the task's base points
 * @param multiplier the player's squad multiplier when they scanned (1.0 without a squad)
 * @param xpEarned   {@code points × multiplier}, rounded
 * @param totalXp    the player's XP after this task
 * @param level      the player's level after this task
 */
public record QrTaskCompletionResponse(
        UUID taskId, String title, int points, double multiplier, int xpEarned, int totalXp, int level) {
}
