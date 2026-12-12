package com.example.backend.auth.dto;

import jakarta.validation.constraints.NotBlank;

/** Body of {@code /api/auth/refresh} and {@code /api/auth/logout}. */
public record RefreshTokenRequest(@NotBlank String refreshToken) {
}
