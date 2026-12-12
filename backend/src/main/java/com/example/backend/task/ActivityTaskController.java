package com.example.backend.task;

import java.util.List;
import java.util.UUID;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.security.CurrentUser;
import com.example.backend.task.dto.ActivityClaimPreviewResponse;
import com.example.backend.task.dto.ActivityClaimResponse;
import com.example.backend.task.dto.ActivityConfirmationResponse;
import com.example.backend.task.dto.ActivitySessionResponse;
import com.example.backend.task.dto.ActivityTaskResponse;

/** Activities: players start one and show a QR; the organization's staff scan it and confirm. */
@RestController
@RequestMapping("/api/tasks/activities")
public class ActivityTaskController {

    private final ActivityTaskService activityService;

    public ActivityTaskController(ActivityTaskService activityService) {
        this.activityService = activityService;
    }

    /** {@code GET /api/tasks/activities}: activities I can start now. */
    @GetMapping
    public List<ActivityTaskResponse> available() {
        return activityService.listAvailable();
    }

    /** {@code POST /api/tasks/activities/{taskId}/start}: start (or resume) it and get a fresh QR code. */
    @PostMapping("/{taskId}/start")
    public ActivityClaimResponse start(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID taskId) {
        return activityService.start(CurrentUser.id(jwt), taskId);
    }

    /** {@code GET /api/tasks/activities/sessions/{id}}: my attempt's status (and reward once completed). */
    @GetMapping("/sessions/{sessionId}")
    public ActivitySessionResponse session(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID sessionId) {
        return activityService.getSession(CurrentUser.id(jwt), sessionId);
    }

    /** {@code GET /api/tasks/activities/claims/{code}}: staff preview of a scanned player QR. */
    @GetMapping("/claims/{code}")
    public ActivityClaimPreviewResponse preview(@AuthenticationPrincipal Jwt jwt, @PathVariable String code) {
        return activityService.preview(CurrentUser.id(jwt), code);
    }

    /** {@code POST /api/tasks/activities/claims/{code}/confirm}: staff confirm it; the player is notified. */
    @PostMapping("/claims/{code}/confirm")
    public ActivityConfirmationResponse confirm(@AuthenticationPrincipal Jwt jwt, @PathVariable String code) {
        return activityService.confirm(CurrentUser.id(jwt), code);
    }
}
