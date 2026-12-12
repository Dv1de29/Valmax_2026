package com.example.backend.battle;

import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Stream;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.TaskScheduler;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.battle.dto.PopBattleAllowanceResponse;
import com.example.backend.battle.dto.PopBattleHostResponse;
import com.example.backend.battle.dto.PopBattleResponse;
import com.example.backend.common.error.ApiException;
import com.example.backend.common.error.ConflictException;
import com.example.backend.common.error.NotFoundException;
import com.example.backend.common.realtime.UserSocketEvent;
import com.example.backend.common.security.SecureTokens;
import com.example.backend.common.time.FestivalClock;
import com.example.backend.task.PopBattleTask;
import com.example.backend.task.PopBattleTaskRepository;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;

/**
 * Pop battles between two players who met in person. The host picks a variant and gets a one-time join
 * QR (this one call also checks their daily limit); the opponent scans it and the battle starts for both
 * after a countdown ({@code BATTLE_STARTING} on their sockets). Players report running tap totals about
 * once a second; {@link PopBattleFinisher} decides it when someone reaches the target or time is up.
 * Each player gets {@value #MAX_BATTLES_PER_DAY} battles per festival day, counted when a battle starts.
 */
@Service
public class PopBattleService {

    public static final int MAX_BATTLES_PER_DAY = 3;
    /** How long the host's QR works. */
    public static final Duration JOIN_CODE_LIFETIME = Duration.ofMinutes(2);
    /** 3-2-1 before tapping starts, so both phones begin together. */
    public static final Duration COUNTDOWN = Duration.ofSeconds(3);
    /** Faster than any human: reports above this pace (plus one second of slack) are capped. */
    public static final int MAX_TAPS_PER_SECOND = 15;
    static final String BATTLE_STARTING = "BATTLE_STARTING";
    static final String BATTLE_PROGRESS = "BATTLE_PROGRESS";

    private static final EnumSet<PopBattleStatus> OPEN = EnumSet.of(PopBattleStatus.WAITING, PopBattleStatus.RUNNING);

    private final PopBattleRepository battles;
    private final PopBattleTaskRepository variants;
    private final UserRepository users;
    private final PopBattleFinisher finisher;
    private final TaskScheduler scheduler;
    private final ApplicationEventPublisher events;
    private final FestivalClock clock;

    public PopBattleService(PopBattleRepository battles, PopBattleTaskRepository variants, UserRepository users,
            PopBattleFinisher finisher, TaskScheduler scheduler, ApplicationEventPublisher events, FestivalClock clock) {
        this.battles = battles;
        this.variants = variants;
        this.users = users;
        this.finisher = finisher;
        this.scheduler = scheduler;
        this.events = events;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PopBattleAllowanceResponse allowance(UUID userId) {
        int used = battlesStartedToday(userId);
        return new PopBattleAllowanceResponse(used, MAX_BATTLES_PER_DAY, Math.max(0, MAX_BATTLES_PER_DAY - used));
    }

    /**
     * Hosts a battle of {@code taskId} with a fresh 2-minute join code. Hosting again reuses my waiting
     * battle of the same variant (older codes stop working) and cancels one of another variant. Doesn't use
     * up a daily battle until someone joins. Errors: 404 {@code task_not_found}, 409 {@code task_unavailable},
     * 409 {@code already_in_battle} (mine is running), 409 {@code daily_limit_reached}.
     */
    @Transactional
    public PopBattleHostResponse host(UUID userId, UUID taskId) {
        Instant now = clock.now();
        User me = lockUser(userId);
        PopBattleTask variant = variants.findById(taskId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "task_not_found", "This battle doesn't exist."));
        if (!variant.isAvailableAt(now)) {
            throw new ConflictException("task_unavailable", "This battle isn't available right now.");
        }
        int left = MAX_BATTLES_PER_DAY - battlesStartedToday(userId);
        if (left <= 0) {
            throw dailyLimitReached();
        }

        PopBattle battle = null;
        for (PopBattle open : openBattles(userId, now)) {
            if (open.getStatus() == PopBattleStatus.RUNNING) {
                throw new ConflictException("already_in_battle", "Finish your current battle first.");
            }
            if (open.getTask().getId().equals(taskId) && open.isHost(userId)) {
                battle = open;
            } else {
                open.cancel();
            }
        }
        if (battle == null) {
            battle = battles.save(new PopBattle(variant, me));
        }
        battle.issueJoinCode(SecureTokens.newUrlSafeToken(), now.plus(JOIN_CODE_LIFETIME));
        return new PopBattleHostResponse(battle.getId(), taskId, variant.getTitle(), battle.getTargetTaps(),
                battle.getDurationSeconds(), variant.getPoints(), battle.getJoinCode(),
                PopBattleHostResponse.LINK_PREFIX + battle.getJoinCode(), battle.getJoinExpiresAt(), left);
    }

    /**
     * I scanned a host's QR: the battle starts for both of us after the countdown, and uses one daily battle
     * each. Errors: 404 {@code battle_not_found} (unknown or already started), 409 {@code join_expired},
     * 409 {@code cannot_join_own_battle}, 409 {@code already_in_battle}, 409 {@code daily_limit_reached}
     * (mine) or {@code host_daily_limit_reached}.
     */
    @Transactional
    public PopBattleResponse join(UUID userId, String code) {
        Instant now = clock.now();
        PopBattle battle = battles.findByJoinCode(code.trim())
                .filter(found -> found.getStatus() == PopBattleStatus.WAITING)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "battle_not_found",
                        "This QR code isn't a battle waiting for an opponent."));
        battle = battles.findByIdForUpdate(battle.getId()).orElseThrow();
        if (!battle.isJoinCodeValidAt(now)) {
            throw new ConflictException("join_expired", "This battle QR expired. Ask the host to show a new one.");
        }
        UUID hostId = battle.getHost().getId();
        if (hostId.equals(userId)) {
            throw new ConflictException("cannot_join_own_battle", "You can't battle yourself.");
        }
        // Both players' limits, checked one request at a time (locks in id order, so no deadlock).
        User me = null;
        for (UUID id : Stream.of(userId, hostId).sorted(Comparator.naturalOrder()).toList()) {
            User locked = lockUser(id);
            if (id.equals(userId)) {
                me = locked;
            }
        }
        for (PopBattle open : openBattles(userId, now)) {
            if (open.getStatus() == PopBattleStatus.RUNNING) {
                throw new ConflictException("already_in_battle", "Finish your current battle first.");
            }
            open.cancel(); // I was hosting one myself: joining this one replaces it.
        }
        if (battlesStartedToday(userId) >= MAX_BATTLES_PER_DAY) {
            throw dailyLimitReached();
        }
        if (battlesStartedToday(hostId) >= MAX_BATTLES_PER_DAY) {
            throw new ConflictException("host_daily_limit_reached", "The host has no battles left today.");
        }

        battle.start(me, now.plus(COUNTDOWN));
        UUID battleId = battle.getId();
        // Decided at the end even if nobody reports again (also on any later read, e.g. after a restart).
        scheduler.schedule(() -> finisher.finishIfDue(battleId), battle.getEndsAt().plus(PopBattleFinisher.GRACE));
        PopBattleResponse started = PopBattleResponse.of(battle, now);
        events.publishEvent(new UserSocketEvent(List.of(hostId, userId), BATTLE_STARTING, Map.of("battle", started)));
        return started;
    }

    /**
     * My running tap total. Totals only go up, are capped at the target and at a human pace, and count
     * from {@code startsAt} until {@code endsAt} plus a short grace. Reaching the target ends the battle
     * at once; otherwise both apps get {@code BATTLE_PROGRESS}. Errors: 404 (not my battle),
     * 409 {@code battle_not_running} (still waiting or cancelled). A finished battle just returns its result.
     */
    @Transactional
    public PopBattleResponse reportTaps(UUID userId, UUID battleId, int total) {
        Instant now = clock.now();
        PopBattle battle = myBattle(userId, battleId);
        if (battle.getStatus() == PopBattleStatus.FINISHED) {
            return PopBattleResponse.of(battle, now);
        }
        if (battle.getStatus() != PopBattleStatus.RUNNING) {
            throw new ConflictException("battle_not_running", "This battle isn't running.");
        }
        if (finisher.finishIfDue(battle, now) || now.isBefore(battle.getStartsAt())) {
            return PopBattleResponse.of(battle, now);
        }
        battle.recordTaps(userId, plausible(battle, total, now), now);
        if (battle.someoneReachedTarget()) {
            finisher.finish(battle, now);
        } else {
            events.publishEvent(new UserSocketEvent(
                    List.of(battle.getHost().getId(), battle.getOpponent().getId()), BATTLE_PROGRESS,
                    Map.of("battle", PopBattleResponse.of(battle, now))));
        }
        return PopBattleResponse.of(battle, now);
    }

    /** One of my battles; finishes it first if its time is up (e.g. the scheduler didn't run after a restart). */
    @Transactional
    public PopBattleResponse get(UUID userId, UUID battleId) {
        Instant now = clock.now();
        PopBattle battle = myBattle(userId, battleId);
        finisher.finishIfDue(battle, now);
        return PopBattleResponse.of(battle, now);
    }

    /** The host stops waiting for an opponent. Errors: 404 (not mine), 409 {@code battle_not_waiting}. */
    @Transactional
    public void cancel(UUID userId, UUID battleId) {
        PopBattle battle = myBattle(userId, battleId);
        if (!battle.isHost(userId) || battle.getStatus() != PopBattleStatus.WAITING) {
            throw new ConflictException("battle_not_waiting", "Only a battle you host that nobody joined can be cancelled.");
        }
        battle.cancel();
    }

    /** One of my battles, locked for the rest of the transaction; 404 for anyone else's. */
    private PopBattle myBattle(UUID userId, UUID battleId) {
        return battles.findByIdForUpdate(battleId).filter(battle -> battle.isParticipant(userId))
                .orElseThrow(() -> new NotFoundException("Battle", battleId));
    }

    /** My waiting or running battles, after finishing (locked, like the scheduler) any whose time is up. */
    private List<PopBattle> openBattles(UUID userId, Instant now) {
        return battles.findByPlayerAndStatusIn(userId, OPEN).stream()
                .filter(battle -> battle.getStatus() != PopBattleStatus.RUNNING
                        || !finisher.finishIfDue(battles.findByIdForUpdate(battle.getId()).orElseThrow(), now))
                .toList();
    }

    /** {@code total}, capped at the target and at {@link #MAX_TAPS_PER_SECOND} since the start (+1 s slack). */
    private static int plausible(PopBattle battle, int total, Instant now) {
        Instant until = now.isAfter(battle.getEndsAt()) ? battle.getEndsAt() : now;
        double seconds = Math.max(0, Duration.between(battle.getStartsAt(), until).toMillis()) / 1000.0;
        int maxByPace = (int) Math.ceil((seconds + 1) * MAX_TAPS_PER_SECOND);
        return Math.max(0, Math.min(total, Math.min(battle.getTargetTaps(), maxByPace)));
    }

    private int battlesStartedToday(UUID userId) {
        return (int) battles.countStartedBetween(userId, clock.midnightIn(0), clock.midnightIn(1));
    }

    private User lockUser(UUID userId) {
        return users.findByIdForUpdate(userId).orElseThrow(() -> new NotFoundException("User", userId));
    }

    private static ConflictException dailyLimitReached() {
        return new ConflictException("daily_limit_reached",
                "You've played your " + MAX_BATTLES_PER_DAY + " battles today. Come back tomorrow!");
    }
}
