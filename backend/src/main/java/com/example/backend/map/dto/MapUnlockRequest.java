package com.example.backend.map.dto;

import jakarta.validation.constraints.NotNull;

/**
 * Body of {@code POST /api/map/unlock/{pinId}}: how the app knows the player is there.
 *
 * @param method {@code GEOFENCE} (a real GPS fix inside the zone) or {@code DEMO} (simulated walk). Trusted for
 *               now: the app checks the distance; the server doesn't recheck it.
 */
public record MapUnlockRequest(@NotNull(message = "Say how you got there.") Method method) {

    public enum Method {
        GEOFENCE,
        DEMO
    }
}
