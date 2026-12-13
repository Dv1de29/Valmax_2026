package com.example.backend.map.dto;

/**
 * After collecting a hidden package.
 *
 * @param xpAwarded  {@code rewardXp × multiplier}, now in my real XP
 * @param packageXp  all my XP from packages
 */
public record MapDropClaimResponse(MapDropResponse drop, int xpAwarded, int packageXp) {
}
