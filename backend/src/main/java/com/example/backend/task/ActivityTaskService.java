package com.example.backend.task;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.error.ApiException;
import com.example.backend.common.error.ConflictException;
import com.example.backend.common.error.NotFoundException;
import com.example.backend.common.security.SecureTokens;
import com.example.backend.common.time.FestivalClock;
import com.example.backend.task.dto.ActivityClaimPreviewResponse;
import com.example.backend.task.dto.ActivityClaimResponse;
import com.example.backend.task.dto.ActivityConfirmationResponse;
import com.example.backend.task.dto.ActivitySessionResponse;
import com.example.backend.task.dto.ActivityTaskResponse;
import com.example.backend.task.dto.TaskCompletionResponse;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;
import com.example.backend.user.dto.UserSummaryResponse;

/**
 * Activities: the player starts one and shows a one-time QR; a member of the task's organization scans
 * it, sees who and what, and confirms. Confirming completes the session, pays the XP (with the
 * player's squad multiplier) and pushes {@code TASK_COMPLETED} to the player's app after commit.
 * Once per player per task, like QR tasks.
 */
@Service
public class ActivityTaskService {

    /** How long a player's QR works before they need a fresh one. */
    public static final Duration CLAIM_LIFETIME = Duration.ofMinutes(15);

    private final ActivityTaskRepository activities;
    private final TaskSessionRepository sessions;
    private final UserRepository users;
    private final TaskRewards rewards;
    private final FestivalClock clock;

    public ActivityTaskService(ActivityTaskRepository activities, TaskSessionRepository sessions, UserRepository users,
            TaskRewards rewards, FestivalClock clock) {
        this.activities = activities;
        this.sessions = sessions;
        this.users = users;
        this.rewards = rewards;
        this.clock = clock;
    }

    /** Activities players can start now. */
    @Transactional(readOnly = true)
    public List<ActivityTaskResponse> listAvailable() {
        Instant now = clock.now();
        return activities.findByActiveTrueOrderByTitleAsc().stream()
                .filter(task -> task.isAvailableAt(now))
                // Secret ones are found, not listed (the quest board only hints at them).
                .filter(task -> !task.isSecret())
                .map(ActivityTaskResponse::from)
                .toList();
    }

    /**
     * Starts the activity for the player (or reuses the attempt still waiting for staff) with a fresh
     * 15-minute claim code; older codes for it stop working. Errors: 404 {@code task_not_found},
     * 409 {@code task_unavailable}, 409 {@code already_completed}.
     */
    @Transactional
    public ActivityClaimResponse start(UUID userId, UUID taskId) {
        ActivityTask task = activities.findById(taskId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "task_not_found", "This activity doesn't exist."));
        Instant now = clock.now();
        if (!task.isAvailableAt(now)) {
            throw new ConflictException("task_unavailable", "This activity isn't available right now.");
        }
        if (sessions.existsByTaskAndMemberWithStatus(taskId, userId, TaskSessionStatus.COMPLETED)) {
            throw new ConflictException("already_completed", "You've already completed this activity.");
        }
        TaskSession session = sessions
                .findFirstByTaskIdAndCreatedByIdAndStatusOrderByCreatedAtDesc(taskId, userId, TaskSessionStatus.IN_PROGRESS)
                .orElseGet(() -> {
                    User player = users.findById(userId).orElseThrow(() -> new NotFoundException("User", userId));
                    TaskSession created = new TaskSession(task, player);
                    created.setStatus(TaskSessionStatus.IN_PROGRESS);
                    created.setStartedAt(now);
                    return sessions.save(created);
                });
        session.issueClaim(SecureTokens.newUrlSafeToken(), now.plus(CLAIM_LIFETIME));
        return new ActivityClaimResponse(session.getId(), taskId, task.getTitle(), task.getPoints(),
                session.getClaimCode(), ActivityClaimResponse.LINK_PREFIX + session.getClaimCode(),
                session.getClaimExpiresAt());
    }

    /** One of my activity attempts; 404 for anyone else's. */
    @Transactional(readOnly = true)
    public ActivitySessionResponse getSession(UUID userId, UUID sessionId) {
        TaskSession session = sessions.findByIdAndCreatedById(sessionId, userId)
                .orElseThrow(() -> new NotFoundException("Session", sessionId));
        TaskCompletionResponse result = session.getStatus() == TaskSessionStatus.COMPLETED
                ? TaskCompletionResponse.of(session, session.getCreatedBy())
                : null;
        Task task = session.getTask();
        return new ActivitySessionResponse(session.getId(), task.getId(), task.getTitle(), session.getStatus(),
                session.getClaimExpiresAt(), result);
    }

    /** Staff scanned a player's QR: who and which task, before confirming. Same errors as {@link #confirm}. */
    @Transactional(readOnly = true)
    public ActivityClaimPreviewResponse preview(UUID staffId, String code) {
        TaskSession session = claimForStaff(staffId, code, clock.now());
        Task task = session.getTask();
        return new ActivityClaimPreviewResponse(session.getId(), task.getId(), task.getTitle(), task.getPoints(),
                UserSummaryResponse.from(session.getCreatedBy()), session.getClaimExpiresAt());
    }

    /**
     * Staff confirm the player did the activity: completes it, pays the XP and notifies the player's app.
     * Errors: 404 {@code claim_not_found} (unknown or already used), 409 {@code claim_expired},
     * 403 {@code cannot_confirm_own_task}, 403 {@code not_task_staff} (not in the task's organization),
     * 409 {@code task_unavailable}. Two confirms at once: the second fails on the session's version (409).
     */
    @Transactional
    public ActivityConfirmationResponse confirm(UUID staffId, String code) {
        Instant now = clock.now();
        TaskSession session = claimForStaff(staffId, code, now);
        if (!session.getTask().isAvailableAt(now)) {
            throw new ConflictException("task_unavailable", "This activity isn't available right now.");
        }
        User staff = users.findById(staffId).orElseThrow(() -> new NotFoundException("User", staffId));
        User player = session.getCreatedBy();
        TaskCompletionResponse result = rewards.complete(session, player, now, staff);
        return new ActivityConfirmationResponse(UserSummaryResponse.from(player), result);
    }

    /** The claim behind {@code code}, checked for this staff member. */
    private TaskSession claimForStaff(UUID staffId, String code, Instant now) {
        TaskSession session = sessions.findByClaimCode(code.trim())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "claim_not_found",
                        "This QR code isn't a waiting activity (it may have been used already)."));
        if (!session.isClaimValidAt(now)) {
            throw new ConflictException("claim_expired", "This QR code expired. Ask the player to show a new one.");
        }
        if (session.getCreatedBy().getId().equals(staffId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "cannot_confirm_own_task", "You can't confirm your own activity.");
        }
        User staff = users.findById(staffId).orElseThrow(() -> new NotFoundException("User", staffId));
        if (!staff.isMemberOf(session.getTask().getOrganization())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "not_task_staff",
                    "Only " + session.getTask().getOrganization().getName() + " staff can confirm this activity.");
        }
        return session;
    }
}
