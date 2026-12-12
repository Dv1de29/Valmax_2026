package com.example.backend.squad.dto;

import com.example.backend.squad.Squad;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Body of {@code POST /api/squads}. */
public record CreateSquadRequest(
        @NotBlank(message = "Give your squad a name.")
        @Size(max = Squad.MAX_NAME_LENGTH, message = "Use at most 40 characters.")
        String name) {
}
