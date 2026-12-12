package com.example.backend.squad.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Body of {@code POST /api/squads/join}. Case and a {@code VALMAX-} prefix are ignored. */
public record JoinSquadRequest(
        @NotBlank(message = "Enter the squad code.") @Size(max = 20, message = "That code is too long.") String code) {
}
