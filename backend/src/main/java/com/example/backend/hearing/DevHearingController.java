package com.example.backend.hearing;

import java.util.UUID;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.security.CurrentUser;
import com.example.backend.hearing.dto.HearingCheckResponse;
import com.example.backend.hearing.dto.HearingResultRequest;

import jakarta.validation.Valid;

/**
 * Dev-only hearing checks without the daily windows or the cooldown (the app's Developer menu entry). Still
 * before-then-after and once per cycle; {@code DELETE …/me} starts the cycle over. Exists only with
 * {@code app.dev-seed.enabled=true}.
 */
@RestController
@RequestMapping("/api/dev/tasks/hearing")
@ConditionalOnProperty(name = "app.dev-seed.enabled", havingValue = "true")
public class DevHearingController {

    private final HearingCheckService hearing;

    public DevHearingController(HearingCheckService hearing) {
        this.hearing = hearing;
    }

    @GetMapping("/{taskId}")
    public HearingCheckResponse get(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID taskId) {
        return hearing.get(CurrentUser.id(jwt), taskId, false);
    }

    @PostMapping("/{taskId}/before")
    public HearingCheckResponse before(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID taskId,
            @Valid @RequestBody HearingResultRequest request) {
        return hearing.record(CurrentUser.id(jwt), taskId, HearingPhase.BEFORE, request, false);
    }

    @PostMapping("/{taskId}/after")
    public HearingCheckResponse after(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID taskId,
            @Valid @RequestBody HearingResultRequest request) {
        return hearing.record(CurrentUser.id(jwt), taskId, HearingPhase.AFTER, request, false);
    }

    /** {@code DELETE /api/dev/tasks/hearing/{taskId}/me}: forget my tests of this cycle (XP stays). */
    @DeleteMapping("/{taskId}/me")
    public HearingCheckResponse reset(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID taskId) {
        return hearing.resetCycle(CurrentUser.id(jwt), taskId);
    }
}
