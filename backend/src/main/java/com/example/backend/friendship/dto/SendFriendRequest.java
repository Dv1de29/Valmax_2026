package com.example.backend.friendship.dto;

import java.util.UUID;

import jakarta.validation.constraints.NotNull;

/** Body of {@code POST /api/friends/requests}. */
public record SendFriendRequest(@NotNull(message = "Choose who to add.") UUID userId) {
}
