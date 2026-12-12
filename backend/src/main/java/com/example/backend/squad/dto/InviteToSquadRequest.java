package com.example.backend.squad.dto;

import java.util.UUID;

import jakarta.validation.constraints.NotNull;

/** Body of {@code POST /api/squads/me/invites}: the friend to invite. */
public record InviteToSquadRequest(@NotNull(message = "Choose who to invite.") UUID userId) {
}
