package com.example.backend.battle;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.battle.dto.PopBattleResponse;
import com.example.backend.common.realtime.UserSocketEvent;
import com.example.backend.common.time.FestivalClock;
import com.example.backend.task.TaskRewards;
import com.example.backend.task.TaskSession;
import com.example.backend.task.TaskSessionRepository;
import com.example.backend.user.User;

/**
 * Decides a pop battle and pays it: the first to the target wins, else whoever has more taps when time
 * is up; equal counts are a draw. The winner gets the variant's points as XP (squad multiplier included),
 * a draw gives each player {@value #DRAW_SHARE} of them, the loser nothing. Both apps get
 * {@code BATTLE_FINISHED} after commit. A separate bean so the scheduler's call goes through its
 * transaction.
 */
@Component
public class PopBattleFinisher {

    /** Late tap reports still count this long after {@code endsAt} (the phone's last report in flight). */
    public static final Duration GRACE = Duration.ofMillis(1500);
    public static final double DRAW_SHARE = 0.1;
    static final String BATTLE_FINISHED = "BATTLE_FINISHED";

    private final PopBattleRepository battles;
    private final TaskSessionRepository sessions;
    private final TaskRewards rewards;
    private final ApplicationEventPublisher events;
    private final FestivalClock clock;

    public PopBattleFinisher(PopBattleRepository battles, TaskSessionRepository sessions, TaskRewards rewards,
            ApplicationEventPublisher events, FestivalClock clock) {
        this.battles = battles;
        this.sessions = sessions;
        this.rewards = rewards;
        this.events = events;
        this.clock = clock;
    }

    /** The scheduler's entry point at {@code endsAt + GRACE}: finishes it if it's still running and due. */
    @Transactional
    public void finishIfDue(UUID battleId) {
        battles.findByIdForUpdate(battleId).ifPresent(battle -> finishIfDue(battle, clock.now()));
    }

    /** Finishes a locked battle whose time (plus grace) is up; returns whether it did. */
    @Transactional
    public boolean finishIfDue(PopBattle battle, Instant now) {
        if (battle.getStatus() != PopBattleStatus.RUNNING || now.isBefore(battle.getEndsAt().plus(GRACE))) {
            return false;
        }
        finish(battle, now);
        return true;
    }

    /** Decides and pays a running, locked battle now. */
    @Transactional
    public void finish(PopBattle battle, Instant now) {
        User host = battle.getHost();
        User opponent = battle.getOpponent();
        User winner = winnerOf(battle);
        int hostXp = 0;
        int opponentXp = 0;
        if (winner == null) {
            hostXp = reward(battle, host, now, DRAW_SHARE);
            opponentXp = reward(battle, opponent, now, DRAW_SHARE);
        } else if (winner.getId().equals(host.getId())) {
            hostXp = reward(battle, host, now, 1.0);
        } else {
            opponentXp = reward(battle, opponent, now, 1.0);
        }
        battle.finish(winner, hostXp, opponentXp, now);
        events.publishEvent(new UserSocketEvent(List.of(host.getId(), opponent.getId()), BATTLE_FINISHED,
                Map.of("battle", PopBattleResponse.of(battle, now))));
    }

    /** First to the target, else more taps; {@code null} for a draw. */
    private static User winnerOf(PopBattle battle) {
        Instant hostReached = battle.getHostReachedAt();
        Instant opponentReached = battle.getOpponentReachedAt();
        if (hostReached != null || opponentReached != null) {
            if (opponentReached == null || (hostReached != null && !hostReached.isAfter(opponentReached))) {
                return battle.getHost();
            }
            return battle.getOpponent();
        }
        int difference = Integer.compare(battle.getHostTaps(), battle.getOpponentTaps());
        if (difference == 0) {
            return null;
        }
        return difference > 0 ? battle.getHost() : battle.getOpponent();
    }

    /** A completed one-member session for the player, paid through {@link TaskRewards}. */
    private int reward(PopBattle battle, User player, Instant now, double share) {
        TaskSession session = sessions.save(new TaskSession(battle.getTask(), player));
        return rewards.complete(session, player, now, null, share).xpEarned();
    }
}
