package com.example.backend.user.dto;

import java.util.UUID;

import com.example.backend.user.User;

/**
 * Another user's public profile, as shown in friend lists and search. No email.
 * Mirrored by {@code UserSummaryApiResponse} in {@code Valmax/src/services/api/api.types.ts}.
 */
public record UserSummaryResponse(UUID id, String username, String displayName, String avatarUrl) {

    public static UserSummaryResponse from(User user) {
        return new UserSummaryResponse(user.getId(), user.getUsername(), user.getDisplayName(), user.getAvatarUrl());
    }
}
