package com.example.backend.task;

import java.time.Instant;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.leaderboard.XpService;
import com.example.backend.squad.SquadMemberRepository;
import com.example.backend.squad.SquadMultipliers;
import com.example.backend.task.dto.TaskCompletionResponse;
import com.example.backend.user.User;

/**
 * Completing a task session and paying its reward, the same for every kind of task: the player gets
 * {@code round(points × squad multiplier)} XP (1.0 without a squad). When someone else completed it for
 * the player (a staff member confirming an activity), a {@link TaskCompletedEvent} goes out once the
 * transaction commits, so their app hears it over the socket. A player who completed it themselves
 * (QR scan) already sees the result in the response, so no event.
 */
@Service
public class TaskRewards {

    private final SquadMemberRepository squadMembers;
    private final XpService xp;
    private final ApplicationEventPublisher events;

    public TaskRewards(SquadMemberRepository squadMembers, XpService xp, ApplicationEventPublisher events) {
        this.squadMembers = squadMembers;
        this.xp = xp;
        this.events = events;
    }

    /**
     * Completes {@code session} for {@code player} and awards the XP. Call inside the caller's transaction.
     *
     * @param validatedBy the staff member who confirmed it, or {@code null} when the player did it alone
     */
    @Transactional
    public TaskCompletionResponse complete(TaskSession session, User player, Instant now, User validatedBy) {
        return complete(session, player, now, validatedBy, 1.0);
    }

    /**
     * Same, paying {@code share} of the task's points (e.g. 0.1 for a pop-battle draw):
     * {@code round(points × share × squad multiplier)} XP.
     */
    @Transactional
    public TaskCompletionResponse complete(TaskSession session, User player, Instant now, User validatedBy, double share) {
        double multiplier = squadMultiplier(player.getId());
        int earned = (int) Math.round(session.getTask().getPoints() * share * multiplier);
        session.complete(now, validatedBy, earned, multiplier);
        xp.award(player, earned, now);
        TaskCompletionResponse result = TaskCompletionResponse.of(session, player);
        if (validatedBy != null) {
            events.publishEvent(new TaskCompletedEvent(player.getId(), result));
        }
        return result;
    }

    /** The bonus for the player's squad size right now; 1.0 without a squad. */
    private double squadMultiplier(UUID userId) {
        return squadMembers.findByUserId(userId)
                .map(member -> SquadMultipliers.forMemberCount(member.getSquad().getMembers().size()))
                .orElse(1.0);
    }
}
