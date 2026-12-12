package com.example.backend.squad.dto;

import java.time.Instant;

import com.example.backend.user.dto.UserSummaryResponse;

/** One person in a squad. Mirrored by {@code SquadMemberApiResponse} in the app. */
public record SquadMemberResponse(UserSummaryResponse user, boolean leader, Instant joinedAt) {
}
