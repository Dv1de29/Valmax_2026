package com.example.backend.task.dto;

import com.example.backend.user.dto.UserSummaryResponse;

/** Staff confirmed a player's activity: who got it and the reward they received. */
public record ActivityConfirmationResponse(UserSummaryResponse player, TaskCompletionResponse result) {
}
