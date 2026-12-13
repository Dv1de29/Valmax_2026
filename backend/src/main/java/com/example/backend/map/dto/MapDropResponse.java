package com.example.backend.map.dto;

import java.time.Instant;
import java.util.UUID;

import com.example.backend.map.MapDrop;

/**
 * A hidden package, shaped like the map module's {@code SecretDropDto}. Collecting it pays
 * {@code rewardXp × multiplier}. {@code perk} is always {@code null} (no perks for now).
 */
public record MapDropResponse(
        UUID id, String label, String areaName, double xPercent, double yPercent, int rewardXp, int multiplier,
        String perk, MapDrop.Status status, MapDrop.Reason reason, String nearPinId, Instant spawnedAt,
        Instant expiresAt) {

    public static final String LABEL = "HIDDEN PACKAGE";

    public static MapDropResponse of(MapDrop drop, Instant now) {
        return new MapDropResponse(drop.getId(), LABEL, drop.getAreaName(), drop.getXPercent(), drop.getYPercent(),
                drop.getRewardXp(), drop.getMultiplier(), null, drop.statusAt(now), drop.getReason(),
                drop.getNearPinId(), drop.getCreatedAt(), drop.getExpiresAt());
    }
}
