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
import com.example.backend.task.dto.QrTaskCodeResponse;
import com.example.backend.task.dto.TaskCompletionResponse;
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
    private final TaskRewards rewards;
    private final FestivalClock clock;

    public QrTaskService(QrCodeTaskRepository qrTasks, TaskSessionRepository sessions, UserRepository users,
            TaskRewards rewards, FestivalClock clock) {
        this.qrTasks = qrTasks;
        this.sessions = sessions;
        this.users = users;
        this.rewards = rewards;
        this.clock = clock;
    }

    /**
     * Completes the task whose QR holds {@code token} and gives the player its points as XP, times
     * their squad multiplier. Errors: 404 {@code qr_task_not_found}, 409 {@code task_unavailable}
     * (inactive or outside its time window), 409 {@code already_completed}. Two scans at once can't
     * both pay: the second fails on the user's version (409 {@code conflict}).
     */
    @Transactional
    public TaskCompletionResponse complete(UUID userId, String token) {
        QrCodeTask task = qrTasks.findByQrToken(token.trim())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "qr_task_not_found",
                        "This QR code isn't a Valmax task."));
        Instant now = clock.now();
        if (!task.isAvailableAt(now)) {
            throw new ConflictException("task_unavailable", "This task isn't available right now.");
        }
        if (sessions.existsByTaskAndMemberWithStatus(task.getId(), userId, TaskSessionStatus.COMPLETED)) {
            throw new ConflictException("already_completed", "You've already completed this task.");
        }

        User user = users.findById(userId).orElseThrow(() -> new NotFoundException("User", userId));
        TaskSession session = sessions.save(new TaskSession(task, user));
        return rewards.complete(session, user, now, null);
    }

    /** Every QR task with its code. Dev only (see {@code DevQrCodeController}): the codes complete the tasks. */
    @Transactional(readOnly = true)
    public List<QrTaskCodeResponse> listAllCodes() {
        return qrTasks.findAllByOrderByTitleAsc().stream().map(QrTaskCodeResponse::from).toList();
    }


}
