package com.example.backend.map.dto;

import java.util.List;

/**
 * After walking up to a place.
 *
 * @param xpAwarded pin XP just earned: 0 when it was already unlocked (or is an entrance)
 * @param pinXp     all my pin XP now
 */
public record MapUnlockResponse(String pinId, List<String> unlockedPinIds, int xpAwarded, int pinXp) {
}
