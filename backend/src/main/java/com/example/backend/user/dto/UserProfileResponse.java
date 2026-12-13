package com.example.backend.user.dto;

/**
 * {@code GET /api/users/profile/{id}}: another player's profile page (or my own).
 *
 * @param user     who it is (never their email)
 * @param progress their level, XP, coins, wristband, hype and archetype
 * @param me       whether it's the signed-in player's own profile
 */
public record UserProfileResponse(UserSummaryResponse user, PlayerProgressResponse progress, boolean me) {
}
