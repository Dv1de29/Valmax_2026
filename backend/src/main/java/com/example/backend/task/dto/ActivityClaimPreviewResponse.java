package com.example.backend.task.dto;

import java.time.Instant;
import java.util.UUID;

import com.example.backend.user.dto.UserSummaryResponse;

/** What staff see after scanning a player's activity QR, before confirming: who and which task. */
public record ActivityClaimPreviewResponse(
        UUID sessionId, UUID taskId, String title, int points, UserSummaryResponse player, Instant expiresAt) {
}
