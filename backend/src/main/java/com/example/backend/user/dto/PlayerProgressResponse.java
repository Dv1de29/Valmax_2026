package com.example.backend.user.dto;

import com.example.backend.user.ProfileArchetype;
import com.example.backend.user.Wristband;

/**
 * {@code GET /api/users/me/progress}: the numbers on Home's hero card.
 *
 * @param levelStartXp XP at which the current level started (for the progress bar)
 * @param nextLevelXp  XP at which the next level starts
 * @param hypeLevel    0 to {@code maxHype} stars
 * @param festivalDay  today's festival day (1-based), or {@code null} before or after the festival
 * @param festivalDays how many days the festival lasts
 * @param profileType  persisted dynamic festival archetype for this player
 */
public record PlayerProgressResponse(
        int xp,
        int level,
        int levelStartXp,
        int nextLevelXp,
        Wristband wristband,
        int coins,
        int hypeLevel,
        int maxHype,
        Integer festivalDay,
        int festivalDays,
        ProfileArchetype profileType) {
}
