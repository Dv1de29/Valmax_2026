package com.example.backend.battle.dto;

/** How many pop battles I've played today (host or opponent, counted when they start) of the daily maximum. */
public record PopBattleAllowanceResponse(int used, int max, int remaining) {
}
