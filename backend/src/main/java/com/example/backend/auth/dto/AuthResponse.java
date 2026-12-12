package com.example.backend.auth.dto;

import java.time.Instant;

import com.example.backend.user.dto.UserResponse;

/**
 * Returned by register, login and refresh.
 * Mirrored by {@code AuthApiResponse} in {@code Valmax/src/services/api/api.types.ts}.
 */
public record AuthResponse(
        String accessToken,
        Instant accessTokenExpiresAt,
        String refreshToken,
        UserResponse user) {
}
