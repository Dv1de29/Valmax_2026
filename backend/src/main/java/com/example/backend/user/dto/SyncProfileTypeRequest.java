package com.example.backend.user.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;

/**
 * Optional payload for {@code POST /api/users/me/profile-type} to include client-side map
 * discovery progress when recomputing and persisting the user's archetype.
 */
public record SyncProfileTypeRequest(
        @DecimalMin("0.0") @DecimalMax("100.0") Double discoveryPercent) {
}
