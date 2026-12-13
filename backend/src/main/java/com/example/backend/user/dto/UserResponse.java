package com.example.backend.user.dto;

import java.time.Instant;
import java.util.UUID;

import com.example.backend.organization.dto.OrganizationSummaryResponse;
import com.example.backend.user.ProfileArchetype;
import com.example.backend.user.User;
import com.example.backend.user.UserRole;

/**
 * The signed-in user's own profile. Never includes the password hash.
 * Mirrored by {@code UserApiResponse} in {@code Valmax/src/services/api/api.types.ts}.
 *
 * <p>Build it inside a transaction: {@code organization} is a lazy relation.
 *
 * @param organization who they work for; {@code null} for regular festival-goers
 */
public record UserResponse(
        UUID id,
        String email,
        String username,
        String displayName,
        String avatarUrl,
        UserRole role,
        ProfileArchetype profileType,
        OrganizationSummaryResponse organization,
        Instant createdAt) {

    public static UserResponse from(User user) {
        return new UserResponse(
                user.getId(),
                user.getEmail(),
                user.getUsername(),
                user.getDisplayName(),
                user.getAvatarUrl(),
                user.getRole(),
                user.getProfileType(),
                OrganizationSummaryResponse.from(user.getOrganization()),
                user.getCreatedAt());
    }
}
