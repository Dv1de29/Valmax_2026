package com.example.backend.battle.dto;

import java.time.Instant;
import java.util.UUID;

import com.example.backend.battle.PopBattle;
import com.example.backend.battle.PopBattleStatus;
import com.example.backend.user.dto.UserSummaryResponse;

/**
 * A pop battle as both players' apps see it: in API responses and in the {@code BATTLE_STARTING},
 * {@code BATTLE_PROGRESS} and {@code BATTLE_FINISHED} socket events.
 *
 * @param startsAt  when tapping starts (after a 3-second countdown); {@code null} while waiting
 * @param serverNow the server's time when this was built: the app counts down by the server's clock,
 *                  so both phones start together even if their own clocks differ
 * @param winnerId  {@code null} until finished, and on a draw ({@code draw} true)
 * @param hostXp    XP each player got, once finished
 */
public record PopBattleResponse(
        UUID battleId, UUID taskId, String title, int targetTaps, int durationSeconds, int points,
        PopBattleStatus status, UserSummaryResponse host, UserSummaryResponse opponent,
        Instant startsAt, Instant endsAt, Instant serverNow,
        int hostTaps, int opponentTaps, UUID winnerId, boolean draw, Integer hostXp, Integer opponentXp) {

    public static PopBattleResponse of(PopBattle battle, Instant now) {
        var task = battle.getTask();
        boolean finished = battle.getStatus() == PopBattleStatus.FINISHED;
        return new PopBattleResponse(
                battle.getId(), task.getId(), task.getTitle(), battle.getTargetTaps(), battle.getDurationSeconds(),
                task.getPoints(), battle.getStatus(),
                UserSummaryResponse.from(battle.getHost()),
                battle.getOpponent() == null ? null : UserSummaryResponse.from(battle.getOpponent()),
                battle.getStartsAt(), battle.getEndsAt(), now,
                battle.getHostTaps(), battle.getOpponentTaps(),
                battle.getWinner() == null ? null : battle.getWinner().getId(),
                finished && battle.getWinner() == null,
                battle.getHostXp(), battle.getOpponentXp());
    }
}
