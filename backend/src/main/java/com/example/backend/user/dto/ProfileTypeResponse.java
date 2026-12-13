package com.example.backend.user.dto;

import com.example.backend.user.ProfileArchetype;

/** Response for {@code POST /api/users/me/profile-type}. */
public record ProfileTypeResponse(ProfileArchetype profileType) {
}
