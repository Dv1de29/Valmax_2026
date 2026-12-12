package com.example.backend.task.dto;

import java.time.Instant;
import java.util.UUID;

/**
 * The player's started activity with the QR to show staff.
 *
 * @param claimCode one-time code; the QR holds {@code valmax://tasks/activity/claim/<claimCode>}
 * @param expiresAt when the code stops working (15 minutes); start again for a fresh one
 */
public record ActivityClaimResponse(
        UUID sessionId, UUID taskId, String title, int points, String claimCode, String link, Instant expiresAt) {

    /** What staff scan; the app's scanner (and the link) opens the confirm screen. */
    public static final String LINK_PREFIX = "valmax://tasks/activity/claim/";
}
