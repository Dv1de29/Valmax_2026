package com.example.backend.map;

import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.security.CurrentUser;
import com.example.backend.map.dto.MapDropClaimResponse;
import com.example.backend.map.dto.MapDropResponse;
import com.example.backend.map.dto.MapStateResponse;
import com.example.backend.map.dto.MapUnlockRequest;
import com.example.backend.map.dto.MapUnlockResponse;
import com.example.backend.map.dto.SpawnDropRequest;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/map")
public class MapController {

    private final MapService map;
    private final MapDropService packages;

    public MapController(MapService map, MapDropService packages) {
        this.map = map;
        this.packages = packages;
    }

    /** {@code GET /api/map/state}: my unlocked places, my pin XP and the tasks on pins. */
    @GetMapping("/state")
    public MapStateResponse state(@AuthenticationPrincipal Jwt jwt) {
        return map.state(CurrentUser.id(jwt));
    }

    /** {@code POST /api/map/unlock/{pinId}}: I walked up to this place; pays its pin XP the first time. */
    @PostMapping("/unlock/{pinId}")
    public MapUnlockResponse unlock(
            @AuthenticationPrincipal Jwt jwt, @PathVariable String pinId, @Valid @RequestBody MapUnlockRequest request) {
        return map.unlock(CurrentUser.id(jwt), pinId);
    }

    /** {@code POST /api/map/drops/{id}/claim}: I walked up to a hidden package; first come, first served. */
    @PostMapping("/drops/{dropId}/claim")
    public MapDropClaimResponse claimDrop(
            @AuthenticationPrincipal Jwt jwt, @PathVariable UUID dropId, @Valid @RequestBody MapUnlockRequest request) {
        return packages.claim(CurrentUser.id(jwt), dropId);
    }

    /** {@code POST /api/map/drops}: an organizer hides a crowd-control package (201). */
    @PostMapping("/drops")
    @ResponseStatus(HttpStatus.CREATED)
    public MapDropResponse spawnDrop(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody SpawnDropRequest request) {
        return packages.spawnAsOrganizer(CurrentUser.id(jwt), request);
    }
}
