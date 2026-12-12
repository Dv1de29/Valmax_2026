package com.example.backend.battle.dto;

import java.time.Instant;
import java.util.UUID;

/**
 * My hosted battle with the QR to show my opponent.
 *
 * @param joinCode         one-time code; the QR holds {@code valmax://battles/pop/join/<joinCode>}
 * @param expiresAt        when the code stops working; host again for a fresh one
 * @param battlesLeftToday how many more battles I can play today, this one not counted yet
 *                         (it counts once someone joins)
 */
public record PopBattleHostResponse(
        UUID battleId, UUID taskId, String title, int targetTaps, int durationSeconds, int points,
        String joinCode, String link, Instant expiresAt, int battlesLeftToday) {

    /** What the opponent scans; the app's scanner (and the link) opens the join screen. */
    public static final String LINK_PREFIX = "valmax://battles/pop/join/";
}
