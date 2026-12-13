package com.example.backend.hearing;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.error.ApiException;
import com.example.backend.common.error.ConflictException;
import com.example.backend.common.error.NotFoundException;
import com.example.backend.common.time.FestivalClock;
import com.example.backend.hearing.dto.HearingCheckResponse;
import com.example.backend.hearing.dto.HearingResultRequest;
import com.example.backend.hearing.dto.HearingResultResponse;
import com.example.backend.hearing.dto.HearingStep;
import com.example.backend.hearing.dto.HearingWaitReason;
import com.example.backend.leaderboard.XpService;
import com.example.backend.task.HearingCheckTask;
import com.example.backend.task.HearingCheckTaskRepository;
import com.example.backend.task.TaskRewards;
import com.example.backend.task.TaskSession;
import com.example.backend.task.TaskSessionRepository;
import com.example.backend.task.dto.TaskCompletionResponse;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;

/**
 * Hearing checks, once per cycle ({@link HearingSchedule}): a "before" test in the afternoon, then an "after"
 * test the next morning. Each test is stored with its score and the cycle's day ({@link HearingResult}).
 *
 * <p>The "before" test pays {@link #BASELINE_XP}. The "after" test completes a {@link TaskSession} through
 * {@link TaskRewards} (task points × squad multiplier). XP never depends on the score, so there's no reason
 * to answer badly or well on purpose. Each test locks the user row, so a double tap can't save or pay twice.
 *
 * <p>{@code timeLimits = false} (the dev endpoints) skips the windows and the cooldown, but keeps the order
 * (before, then after) and once per cycle.
 */
@Service
public class HearingCheckService {

    public static final int BASELINE_XP = 50;

    private final HearingCheckTaskRepository checks;
    private final HearingResultRepository results;
    private final TaskSessionRepository sessions;
    private final UserRepository users;
    private final TaskRewards rewards;
    private final XpService xp;
    private final FestivalClock clock;

    public HearingCheckService(HearingCheckTaskRepository checks, HearingResultRepository results,
            TaskSessionRepository sessions, UserRepository users, TaskRewards rewards, XpService xp, FestivalClock clock) {
        this.checks = checks;
        this.results = results;
        this.sessions = sessions;
        this.users = users;
        this.rewards = rewards;
        this.xp = xp;
        this.clock = clock;
    }

    /** The check and my current cycle. 404 {@code task_not_found}. */
    @Transactional(readOnly = true)
    public HearingCheckResponse get(UUID userId, UUID taskId, boolean timeLimits) {
        return state(userId, find(taskId), clock.now(), timeLimits);
    }

    /** My current cycle of {@code check}, with the time limits (the quest board). Call inside a transaction. */
    public HearingCheckResponse stateFor(UUID userId, HearingCheckTask check, Instant now) {
        return state(userId, check, now, true);
    }

    /**
     * Saves a finished test and pays its XP. Errors: 404 {@code task_not_found}, 409 {@code task_unavailable},
     * 409 {@code already_completed} (both done this cycle), 409 {@code before_done}, 409 {@code before_missing},
     * 409 {@code cooldown}, 409 {@code outside_window}.
     */
    @Transactional
    public HearingCheckResponse record(UUID userId, UUID taskId, HearingPhase phase, HearingResultRequest request,
            boolean timeLimits) {
        HearingCheckTask check = find(taskId);
        Instant now = clock.now();
        User player = users.findByIdForUpdate(userId).orElseThrow(() -> new NotFoundException("User", userId));
        if (!check.isAvailableAt(now)) {
            throw new ConflictException("task_unavailable", "This hearing check isn't available right now.");
        }
        HearingCheckResponse current = state(userId, check, now, timeLimits);
        if (current.available() != phase) {
            throw refusal(phase, current);
        }

        LocalDate day = current.day();
        HearingResult result = results.save(new HearingResult(player, check, phase, request.score(),
                request.headphones(), day, now));
        if (phase == HearingPhase.BEFORE) {
            xp.award(player, BASELINE_XP, now);
        } else {
            TaskSession session = sessions.save(new TaskSession(check, player));
            rewards.complete(session, player, now, null);
            result.setSession(session);
        }
        return state(userId, check, now, timeLimits);
    }

    /** Dev: forget my tests of the current cycle (and its completed session), so it can be played again. XP stays. */
    @Transactional
    public HearingCheckResponse resetCycle(UUID userId, UUID taskId) {
        HearingCheckTask check = find(taskId);
        Instant now = clock.now();
        List<HearingResult> mine = results.findByUserIdAndTaskIdAndHearingDay(userId, taskId, HearingSchedule.cycleDay(now));
        List<TaskSession> paid = mine.stream().map(HearingResult::getSession).filter(session -> session != null).toList();
        results.deleteAll(mine);
        results.flush();
        sessions.deleteAll(paid);
        return state(userId, check, now, false);
    }

    private HearingCheckTask find(UUID taskId) {
        return checks.findById(taskId).orElseThrow(
                () -> new ApiException(HttpStatus.NOT_FOUND, "task_not_found", "This hearing check doesn't exist."));
    }

    /** The error for taking {@code phase} when it isn't the available one. */
    private static ConflictException refusal(HearingPhase phase, HearingCheckResponse current) {
        if (current.step() == HearingStep.COMPLETED) {
            return new ConflictException("already_completed",
                    "You've done both tests today. A new hearing check starts at 12:00.");
        }
        if (phase == HearingPhase.BEFORE) {
            return current.before() != null
                    ? new ConflictException("before_done", "You've already taken today's \"before\" test.")
                    : new ConflictException("outside_window", "The \"before\" test is open from 12:00 to 18:00.");
        }
        if (current.before() == null) {
            return new ConflictException("before_missing",
                    "Take the \"before\" test first (12:00 to 18:00), so there's something to compare with.");
        }
        return current.waitReason() == HearingWaitReason.COOLDOWN
                ? new ConflictException("cooldown", "Leave at least 3 hours between the two tests.")
                : new ConflictException("outside_window",
                        "The \"after\" test is open from 06:00 to 12:00 the morning after your \"before\" test.");
    }

    private HearingCheckResponse state(UUID userId, HearingCheckTask check, Instant now, boolean timeLimits) {
        LocalDate day = HearingSchedule.cycleDay(now);
        List<HearingResult> mine = results.findByUserIdAndTaskIdAndHearingDay(userId, check.getId(), day);
        HearingResult before = ofPhase(mine, HearingPhase.BEFORE);
        HearingResult after = ofPhase(mine, HearingPhase.AFTER);

        HearingStep step;
        HearingPhase available = null;
        HearingWaitReason waitReason = null;
        Instant nextOpensAt = null;
        if (after != null) {
            step = HearingStep.COMPLETED;
            waitReason = HearingWaitReason.DONE_TODAY;
            nextOpensAt = timeLimits ? HearingSchedule.cycleEnds(day) : null;
        } else if (before == null) {
            step = HearingStep.NOT_STARTED;
            if (!timeLimits || HearingSchedule.inBeforeWindow(day, now)) {
                available = HearingPhase.BEFORE;
            } else {
                waitReason = HearingWaitReason.MISSED_BEFORE;
                nextOpensAt = HearingSchedule.cycleEnds(day);
            }
        } else {
            step = HearingStep.BEFORE_DONE;
            Instant cooldownEnds = before.getRecordedAt().plus(HearingSchedule.COOLDOWN);
            Instant afterOpens = HearingSchedule.afterOpens(day);
            Instant opens = cooldownEnds.isAfter(afterOpens) ? cooldownEnds : afterOpens;
            if (!timeLimits || !now.isBefore(opens)) {
                available = HearingPhase.AFTER;
            } else {
                waitReason = now.isBefore(afterOpens) ? HearingWaitReason.WAIT_FOR_AFTER : HearingWaitReason.COOLDOWN;
                nextOpensAt = opens;
            }
        }

        TaskCompletionResponse completion = after != null && after.getSession() != null
                ? TaskCompletionResponse.of(after.getSession(), after.getSession().getCreatedBy())
                : null;
        return new HearingCheckResponse(check.getId(), check.getTitle(), check.getDescription(), check.getPoints(),
                BASELINE_XP, day, timeLimits, step, available, waitReason, nextOpensAt,
                HearingResultResponse.of(before), HearingResultResponse.of(after), completion);
    }

    private static HearingResult ofPhase(List<HearingResult> mine, HearingPhase phase) {
        return mine.stream().filter(result -> result.getPhase() == phase).findFirst().orElse(null);
    }
}
