package com.example.backend.map.dto;

import java.util.List;

/**
 * My map: the places I've unlocked (the entrance always), the tasks on pins, the hidden packages I can see, and
 * my map XP (pin XP + package XP, both already in my real total).
 *
 * @param pinXp     XP from unlocking places
 * @param packageXp XP from hidden packages I collected
 * @param drops     every package still out there, plus the ones I collected
 */
public record MapStateResponse(
        List<String> unlockedPinIds, int pinXp, int packageXp, List<MapTaskResponse> tasks, List<MapDropResponse> drops) {
}
