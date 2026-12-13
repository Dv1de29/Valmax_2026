package com.example.backend.map;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.security.CurrentUser;
import com.example.backend.map.dto.MapDropResponse;
import com.example.backend.map.dto.MapStateResponse;
import com.example.backend.map.dto.SpawnDropRequest;

import jakarta.validation.Valid;

/** Dev-only map tools (Reset Fog, the demo drawer's crowd bottleneck). Exists only with {@code app.dev-seed.enabled=true}. */
@RestController
@RequestMapping("/api/dev/map")
@ConditionalOnProperty(name = "app.dev-seed.enabled", havingValue = "true")
public class DevMapController {

    private final MapService map;
    private final MapDropService packages;

    public DevMapController(MapService map, MapDropService packages) {
        this.map = map;
        this.packages = packages;
    }

    /** {@code DELETE /api/dev/map/unlocks}: forget my unlocked places (the XP stays). */
    @DeleteMapping("/unlocks")
    public MapStateResponse resetUnlocks(@AuthenticationPrincipal Jwt jwt) {
        return map.resetUnlocks(CurrentUser.id(jwt));
    }

    /** {@code POST /api/dev/map/drops}: any signed-in tester hides a crowd-control package (the demo drawer). */
    @PostMapping("/drops")
    @ResponseStatus(HttpStatus.CREATED)
    public MapDropResponse spawnDrop(@Valid @RequestBody SpawnDropRequest request) {
        return packages.spawn(request);
    }
}
