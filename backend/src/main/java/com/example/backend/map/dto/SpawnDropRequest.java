package com.example.backend.map.dto;

import com.example.backend.map.MapDrop;
import com.example.backend.map.MapLocation;

import jakarta.validation.constraints.Size;

/**
 * Body of {@code POST /api/map/drops}: hide a package to pull players away from a crowded place.
 *
 * @param reason      {@code BOTTLENECK} (default) or {@code ORGANIZER}; {@code SEED} isn't allowed here
 * @param sourcePinId the crowded place; the package goes to the free spot furthest from it. {@code null}: any free spot
 */
public record SpawnDropRequest(
        MapDrop.Reason reason,
        @Size(max = MapLocation.MAX_PIN_ID_LENGTH, message = "Use at most 40 characters.") String sourcePinId) {
}
