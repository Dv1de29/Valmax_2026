package com.example.backend.user.dto;

import java.time.Instant;
import java.util.UUID;

import com.example.backend.organization.Organization;
import com.example.backend.user.PlayerLevels;
import com.example.backend.user.ProfileArchetype;
import com.example.backend.user.User;
import com.example.backend.user.UserRole;
import com.example.backend.user.Wristband;

/**
 * Admin view of a user profile ({@code GET/POST /api/admin/profiles}). Never exposes password hashes.
 */
public record AdminProfileResponse(
        UUID id,
        String email,
        String username,
        String displayName,
        String avatarUrl,
        UserRole role,
        ProfileArchetype profileType,
        int xp,
        int level,
        Wristband wristband,
        int coins,
        int hypeLevel,
        UUID organizationId,
        String organizationName,
        boolean sponsorOrganization,
        Instant createdAt) {

    public static AdminProfileResponse from(User user) {
        int level = PlayerLevels.levelFor(user.getXp());
        Organization org = user.getOrganization();
        return new AdminProfileResponse(
                user.getId(),
                user.getEmail(),
                user.getUsername(),
                user.getDisplayName(),
                user.getAvatarUrl(),
                user.getRole(),
                user.getProfileType(),
                user.getXp(),
                level,
                PlayerLevels.wristbandFor(level),
                user.getCoins(),
                user.getHypeLevel(),
                org != null ? org.getId() : null,
                org != null ? org.getName() : null,
                org != null && org.isSponsor(),
                user.getCreatedAt());
    }
}
