package com.example.backend.task;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.error.ApiException;
import com.example.backend.common.error.ConflictException;
import com.example.backend.common.error.NotFoundException;
import com.example.backend.common.time.FestivalClock;
import com.example.backend.squad.SquadMemberRepository;
import com.example.backend.squad.SquadMultipliers;
import com.example.backend.task.dto.QrTaskCodeResponse;
import com.example.backend.task.dto.QrTaskCompletionResponse;
import com.example.backend.user.PlayerLevels;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;

/**
 * QR tasks: any player completes one by scanning its code and gets its points as XP.
 * Solo only for now: a completion is a one-member {@link TaskSession}, created already completed.
 */
@Service
public class QrTaskService {

    private final QrCodeTaskRepository qrTasks;
    private final TaskSessionRepository sessions;
    private final UserRepository users;
    private final SquadMemberRepository squadMembers;
    private final FestivalClock clock;

    public QrTaskService(QrCodeTaskRepository qrTasks, TaskSessionRepository sessions, UserRepository users,
            SquadMemberRepository squadMembers, FestivalClock clock) {
        this.qrTasks = qrTasks;
        this.sessions = sessions;
        this.users = users;
        this.squadMembers = squadMembers;
        this.clock = clock;
    }

    /**
     * Completes the task whose QR holds {@code token} and gives the player its points as XP, times
     * their squad multiplier. Errors: 404 {@code qr_task_not_found}, 409 {@code task_unavailable}
     * (inactive or outside its time window), 409 {@code already_completed}. Two scans at once can't
     * both pay: the second fails on the user's version (409 {@code conflict}).
     */
    @Transactional
    public QrTaskCompletionResponse complete(UUID userId, String token) {
        QrCodeTask task = qrTasks.findByQrToken(token.trim())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "qr_task_not_found",
                        "This QR code isn't a Valmax task."));
        Instant now = clock.now();
        if (!isAvailable(task, now)) {
            throw new ConflictException("task_unavailable", "This task isn't available right now.");
        }
        if (sessions.existsByTaskAndMemberWithStatus(task.getId(), userId, TaskSessionStatus.COMPLETED)) {
            throw new ConflictException("already_completed", "You've already completed this task.");
        }

        User user = users.findById(userId).orElseThrow(() -> new NotFoundException("User", userId));
        TaskSession session = new TaskSession(task, user);
        session.setStartedAt(now);
        session.setCompletedAt(now);
        session.setStatus(TaskSessionStatus.COMPLETED);
        sessions.save(session);

        double multiplier = squadMultiplier(userId);
        int xpEarned = (int) Math.round(task.getPoints() * multiplier);
        user.addXp(xpEarned);
        return new QrTaskCompletionResponse(task.getId(), task.getTitle(), task.getPoints(), multiplier, xpEarned,
                user.getXp(), PlayerLevels.levelFor(user.getXp()));
    }

    /** Every QR task with its code. Dev only (see {@code DevQrCodeController}): the codes complete the tasks. */
    @Transactional(readOnly = true)
    public List<QrTaskCodeResponse> listAllCodes() {
        return qrTasks.findAllByOrderByTitleAsc().stream().map(QrTaskCodeResponse::from).toList();
    }

    private static boolean isAvailable(Task task, Instant now) {
        return task.isActive()
                && (task.getStartsAt() == null || !now.isBefore(task.getStartsAt()))
                && (task.getEndsAt() == null || now.isBefore(task.getEndsAt()));
    }

    /** The bonus for the player's squad size right now; 1.0 without a squad. */
    private double squadMultiplier(UUID userId) {
        return squadMembers.findByUserId(userId)
                .map(member -> SquadMultipliers.forMemberCount(member.getSquad().getMembers().size()))
                .orElse(1.0);
    }
}
