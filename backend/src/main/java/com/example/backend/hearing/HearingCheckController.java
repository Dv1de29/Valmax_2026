package com.example.backend.hearing;

import java.util.UUID;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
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

/** Hearing checks with their daily windows ({@link HearingSchedule}): my cycle, and saving each test. */
@RestController
@RequestMapping("/api/tasks/hearing")
public class HearingCheckController {

    private final HearingCheckService hearing;

    public HearingCheckController(HearingCheckService hearing) {
        this.hearing = hearing;
    }

    /** {@code GET /api/tasks/hearing/{taskId}}: the check and my current cycle. */
    @GetMapping("/{taskId}")
    public HearingCheckResponse get(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID taskId) {
        return hearing.get(CurrentUser.id(jwt), taskId, true);
    }

    /** {@code POST /api/tasks/hearing/{taskId}/before}: I took the "before" test (12:00-18:00). */
    @PostMapping("/{taskId}/before")
    public HearingCheckResponse before(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID taskId,
            @Valid @RequestBody HearingResultRequest request) {
        return hearing.record(CurrentUser.id(jwt), taskId, HearingPhase.BEFORE, request, true);
    }

    /** {@code POST /api/tasks/hearing/{taskId}/after}: I took the "after" test (06:00-12:00); completes the cycle. */
    @PostMapping("/{taskId}/after")
    public HearingCheckResponse after(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID taskId,
            @Valid @RequestBody HearingResultRequest request) {
        return hearing.record(CurrentUser.id(jwt), taskId, HearingPhase.AFTER, request, true);
    }
}
