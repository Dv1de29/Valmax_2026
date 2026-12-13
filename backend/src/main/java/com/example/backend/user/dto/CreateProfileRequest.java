package com.example.backend.user.dto;

import com.example.backend.user.ProfileArchetype;
import com.example.backend.user.User;
import com.example.backend.user.UserRole;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Payload for {@code POST /api/admin/profiles}: creates a festival user profile with identity,
 * role/organization, and initial festival progression (archetype, XP, coins, hype).
 */
public record CreateProfileRequest(
        @NotBlank(message = "Email is required.")
        @Email(message = "Enter a valid email address.")
        @Size(max = 254)
        String email,

        @NotBlank(message = "Username is required.")
        @Pattern(regexp = "^[A-Za-z0-9._]{3,30}$",
                message = "Username must be 3-30 letters, digits, dots or underscores.")
        String username,

        @NotBlank(message = "Display name is required.")
        @Size(max = 60, message = "Display name must be at most 60 characters.")
        String displayName,

        @NotBlank(message = "Password is required.")
        @Size(min = 8, max = 72, message = "Password must be 8-72 characters.")
        String password,

        @Size(max = 500, message = "Avatar URL must be at most 500 characters.")
        String avatarUrl,

        UserRole role,

        @Size(max = 80, message = "Organization name must be at most 80 characters.")
        String organizationName,

        Boolean sponsorOrganization,

        /** Explicit archetype; when {@code null}, computed automatically from initial stats. */
        ProfileArchetype profileType,

        @Min(value = 0, message = "XP must be 0 or greater.")
        Integer xp,

        @Min(value = 0, message = "Coins must be 0 or greater.")
        Integer coins,

        @Min(value = 0, message = "Hype must be between 0 and " + User.MAX_HYPE + ".")
        @Max(value = User.MAX_HYPE, message = "Hype must be between 0 and " + User.MAX_HYPE + ".")
        Integer hypeLevel) {
}
