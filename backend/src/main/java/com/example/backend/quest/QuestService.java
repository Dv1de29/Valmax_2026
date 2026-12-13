package com.example.backend.quest;

import java.time.Instant;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import com.example.backend.battle.PopBattleService;
import com.example.backend.battle.dto.PopBattleAllowanceResponse;
import com.example.backend.common.time.FestivalClock;
import com.example.backend.hearing.HearingCheckService;
import com.example.backend.hearing.dto.HearingCheckResponse;
import com.example.backend.map.MapLocation;
import com.example.backend.quest.dto.QuestBoardResponse;
import com.example.backend.quest.dto.QuestLockReason;
import com.example.backend.quest.dto.QuestResponse;
import com.example.backend.quest.dto.QuestStatus;
import com.example.backend.task.HearingCheckTask;
import com.example.backend.task.PopBattleTask;
import com.example.backend.task.Task;
import com.example.backend.task.TaskRepository;
import com.example.backend.task.TaskSession;
import com.example.backend.task.TaskSessionRepository;
import com.example.backend.task.TaskSessionStatus;
import com.example.backend.task.TaskType;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The player's quest board: a read-only view over every playable task (QR codes, activities, pop
 * battles, hearing checks) with where each stands for me. It changes nothing; tasks are still done through their own
 * flows (scan, staff confirmation, battle).
 */
@Service
public class QuestService {

    /** The kinds the app can play; the others have no player flow yet. */
    static final Set<TaskType> PLAYABLE = EnumSet.of(TaskType.QR_CODE, TaskType.ACTIVITY, TaskType.POP_BATTLE,
            TaskType.HEARING_CHECK);

    private final TaskRepository tasks;
    private final TaskSessionRepository sessions;
    private final PopBattleService battles;
    private final HearingCheckService hearing;
    private final FestivalClock clock;

    public QuestService(TaskRepository tasks, TaskSessionRepository sessions, PopBattleService battles,
            HearingCheckService hearing, FestivalClock clock) {
        this.tasks = tasks;
        this.sessions = sessions;
        this.battles = battles;
        this.hearing = hearing;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public QuestBoardResponse board(UUID userId) {
        Instant now = clock.now();
        List<TaskSession> mine = sessions.findJoinedByMember(userId,
                EnumSet.of(TaskSessionStatus.COMPLETED, TaskSessionStatus.IN_PROGRESS));
        Map<UUID, TaskSession> completed = latestByTask(mine, TaskSessionStatus.COMPLETED);
        Map<UUID, TaskSession> inProgress = latestByTask(mine, TaskSessionStatus.IN_PROGRESS);
        PopBattleAllowanceResponse allowance = battles.allowance(userId);

        List<QuestResponse> quests = tasks.findByActiveTrue().stream()
                .filter(task -> PLAYABLE.contains(task.getType()))
                .map(task -> task.getType() == TaskType.HEARING_CHECK
                        ? Optional.of(hearingQuest(task, userId, now))
                        : toQuest(task, now, completed.get(task.getId()), inProgress.get(task.getId()), allowance))
                .flatMap(Optional::stream)
                .sorted(BOARD_ORDER)
                .toList();

        // Battles and hearing checks repeat, so they don't count towards "n of m done".
        List<QuestResponse> oneTime = quests.stream()
                .filter(quest -> quest.type() != TaskType.POP_BATTLE && quest.type() != TaskType.HEARING_CHECK)
                .toList();
        int done = (int) oneTime.stream().filter(quest -> quest.status() == QuestStatus.COMPLETED).count();
        int xp = mine.stream()
                .filter(session -> session.getStatus() == TaskSessionStatus.COMPLETED)
                .map(TaskSession::getXpAwarded)
                .filter(Objects::nonNull)
                .mapToInt(Integer::intValue)
                .sum();
        return new QuestBoardResponse(quests, done, oneTime.size(), xp, allowance);
    }

    /** Featured first, then what I can do, then locked, then done; most XP first within each. */
    private static final Comparator<QuestResponse> BOARD_ORDER = Comparator
            .comparing((QuestResponse quest) -> !quest.featured())
            .thenComparing(quest -> switch (quest.status()) {
                case IN_PROGRESS -> 0;
                case AVAILABLE -> 1;
                case LOCKED -> 2;
                case COMPLETED -> 3;
            })
            .thenComparing(QuestResponse::points, Comparator.reverseOrder());

    /** Empty for a quest that's over and I never completed (nothing left to show). */
    private Optional<QuestResponse> toQuest(Task task, Instant now, TaskSession completedSession,
            TaskSession waitingSession, PopBattleAllowanceResponse allowance) {
        boolean isBattle = task.getType() == TaskType.POP_BATTLE;
        // Battles repeat (a few a day), so they're never "completed" for good.
        boolean isDone = !isBattle && completedSession != null;
        boolean isOver = task.getEndsAt() != null && !now.isBefore(task.getEndsAt());
        if (isOver && !isDone) {
            return Optional.empty();
        }

        QuestStatus status;
        QuestLockReason lockReason = null;
        if (isDone) {
            status = QuestStatus.COMPLETED;
        } else if (task.getStartsAt() != null && now.isBefore(task.getStartsAt())) {
            status = QuestStatus.LOCKED;
            lockReason = QuestLockReason.UPCOMING;
        } else if (isBattle && allowance.remaining() == 0) {
            status = QuestStatus.LOCKED;
            lockReason = QuestLockReason.DAILY_LIMIT;
        } else if (waitingSession != null) {
            status = QuestStatus.IN_PROGRESS;
        } else {
            status = QuestStatus.AVAILABLE;
        }

        return Optional.of(response(task, status, lockReason,
                status == QuestStatus.IN_PROGRESS ? waitingSession.getId() : null,
                isDone ? completedSession.getXpAwarded() : null,
                isDone ? completedSession.getCompletedAt() : null,
                task.getStartsAt()));
    }

    /**
     * A hearing check repeats once per cycle ({@code HearingSchedule}), so its status is this cycle's: done →
     * COMPLETED, "before" done → IN_PROGRESS, "before" missed → LOCKED (UPCOMING, with {@code startsAt} =
     * when the next cycle opens), else AVAILABLE.
     */
    private QuestResponse hearingQuest(Task task, UUID userId, Instant now) {
        HearingCheckResponse cycle = hearing.stateFor(userId, Task.as(task, HearingCheckTask.class), now);
        return switch (cycle.step()) {
            case COMPLETED -> response(task, QuestStatus.COMPLETED, null, null,
                    cycle.completion() != null ? cycle.completion().xpEarned() : null,
                    cycle.after().recordedAt(), task.getStartsAt());
            case BEFORE_DONE -> response(task, QuestStatus.IN_PROGRESS, null, null, null, null, task.getStartsAt());
            case NOT_STARTED -> cycle.available() != null
                    ? response(task, QuestStatus.AVAILABLE, null, null, null, null, task.getStartsAt())
                    : response(task, QuestStatus.LOCKED, QuestLockReason.UPCOMING, null, null, null, cycle.nextOpensAt());
        };
    }

    private static QuestResponse response(Task task, QuestStatus status, QuestLockReason lockReason, UUID sessionId,
            Integer xpEarned, Instant completedAt, Instant startsAt) {
        boolean isDone = status == QuestStatus.COMPLETED;
        boolean isBattle = task.getType() == TaskType.POP_BATTLE;
        boolean hidden = task.isSecret() && !isDone;
        PopBattleTask battle = isBattle ? Task.as(task, PopBattleTask.class) : null;
        String locationName = Optional.ofNullable(task.getLocation()).map(MapLocation::getName).orElse(null);
        String pinId = Optional.ofNullable(task.getLocation()).map(MapLocation::getPinId).orElse(null);
        return new QuestResponse(
                task.getId(),
                task.getType(),
                hidden ? null : task.getTitle(),
                hidden ? null : task.getDescription(),
                hidden ? locationName : null,
                task.getPoints(),
                task.getDifficulty(),
                task.getEstimatedMinutes(),
                task.isFeatured(),
                task.isSecret(),
                isBattle || task.getMaxParticipants() > 1,
                task.getOrganization().getName(),
                task.getOrganization().isSponsor() ? task.getOrganization().getName() : null,
                locationName,
                pinId,
                startsAt,
                task.getEndsAt(),
                status,
                lockReason,
                sessionId,
                xpEarned,
                completedAt,
                battle != null ? battle.getTargetTaps() : null,
                battle != null ? battle.getDurationSeconds() : null);
    }

    /** My newest session of each task in that status. */
    private static Map<UUID, TaskSession> latestByTask(List<TaskSession> mine, TaskSessionStatus status) {
        Map<UUID, TaskSession> byTask = new HashMap<>();
        mine.stream()
                .filter(session -> session.getStatus() == status)
                .forEach(session -> byTask.merge(session.getTask().getId(), session,
                        (a, b) -> a.getCreatedAt().isAfter(b.getCreatedAt()) ? a : b));
        return byTask;
    }
}
