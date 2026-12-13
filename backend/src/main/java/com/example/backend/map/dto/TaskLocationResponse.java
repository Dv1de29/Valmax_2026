package com.example.backend.map.dto;

import com.example.backend.map.MapLocation;

/** Where a task happens, inside task responses: the map pin's id (for the app's map) and its name. */
public record TaskLocationResponse(String pinId, String name) {

    /** {@code null} for a task not tied to a place. Call inside a transaction: the relation is lazy. */
    public static TaskLocationResponse of(MapLocation location) {
        return location == null ? null : new TaskLocationResponse(location.getPinId(), location.getName());
    }
}
