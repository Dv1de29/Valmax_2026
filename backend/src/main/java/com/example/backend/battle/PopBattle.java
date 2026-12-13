package com.example.backend.battle;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

import com.example.backend.common.persistence.BaseEntity;
import com.example.backend.task.PopBattleTask;
import com.example.backend.user.User;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/**
 * One pop battle between a host and an opponent who met in person. The host's phone shows a one-time
 * join QR ({@code joinCode}); the opponent scans it and the server sets the start and end times both
 * phones count down to. Players report their running tap totals; the first to {@code targetTaps}, or
 * whoever has more at {@code endsAt}, wins. The variant's settings are copied in when hosted, so
 * editing the variant never changes a battle in progress. Rules live in {@code PopBattleService}.
 */
@Entity
@Table(
        name = "pop_battles",
        uniqueConstraints = @UniqueConstraint(name = "uk_pop_battles_join_code", columnNames = "join_code"),
        indexes = {
            @Index(name = "idx_pop_battles_host", columnList = "host_id"),
            @Index(name = "idx_pop_battles_opponent", columnList = "opponent_id")
        })
public class PopBattle extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "task_id", nullable = false)
    private PopBattleTask task;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "host_id", nullable = false)
    private User host;

    /** {@code null} while waiting for someone to scan the join QR. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "opponent_id")
    private User opponent;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PopBattleStatus status = PopBattleStatus.WAITING;

    @Column(nullable = false)
    private int targetTaps;

    @Column(nullable = false)
    private int durationSeconds;

    /** One-time code in the host's QR; cleared once someone joins. */
    @Column(length = 64)
    private String joinCode;

    private Instant joinExpiresAt;

    /** When tapping starts (after the countdown) and ends; set when the opponent joins. */
    private Instant startsAt;

    private Instant endsAt;

    @Column(nullable = false)
    private int hostTaps;

    @Column(nullable = false)
    private int opponentTaps;

    /** When each player's report reached {@code targetTaps}; the first one wins. */
    private Instant hostReachedAt;

    private Instant opponentReachedAt;

    /** {@code null} on a draw (and until finished). */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "winner_id")
    private User winner;

    /** XP each player got from it, once finished. */
    private Integer hostXp;

    private Integer opponentXp;

    private Instant finishedAt;

    protected PopBattle() {
        // for JPA
    }

    public PopBattle(PopBattleTask task, User host) {
        this.task = task;
        this.host = host;
        this.targetTaps = task.getTargetTaps();
        this.durationSeconds = task.getDurationSeconds();
    }

    /** A fresh join QR code (older ones stop working). */
    public void issueJoinCode(String code, Instant expiresAt) {
        this.joinCode = code;
        this.joinExpiresAt = expiresAt;
    }

    public boolean isJoinCodeValidAt(Instant now) {
        return status == PopBattleStatus.WAITING && joinCode != null && now.isBefore(joinExpiresAt);
    }

    /** The opponent scanned the QR: the battle runs from {@code startsAt} for {@code durationSeconds}. */
    public void start(User opponent, Instant startsAt) {
        if (status != PopBattleStatus.WAITING) {
            throw new IllegalStateException("Battle " + getId() + " isn't waiting");
        }
        this.opponent = opponent;
        this.startsAt = startsAt;
        this.endsAt = startsAt.plus(Duration.ofSeconds(durationSeconds));
        this.status = PopBattleStatus.RUNNING;
        this.joinCode = null;
        this.joinExpiresAt = null;
    }

    public void cancel() {
        if (status != PopBattleStatus.WAITING) {
            throw new IllegalStateException("Only a waiting battle can be cancelled");
        }
        this.status = PopBattleStatus.CANCELLED;
        this.joinCode = null;
    }

    public boolean isParticipant(UUID userId) {
        return host.getId().equals(userId) || (opponent != null && opponent.getId().equals(userId));
    }

    public boolean isHost(UUID userId) {
        return host.getId().equals(userId);
    }

    /**
     * Records a player's running total (already checked by the service). Totals only go up, so a late or
     * repeated report can't lower it. Notes when the player first reaches the target.
     */
    public void recordTaps(UUID userId, int total, Instant now) {
        if (isHost(userId)) {
            hostTaps = Math.max(hostTaps, total);
            if (hostTaps >= targetTaps && hostReachedAt == null) {
                hostReachedAt = now;
            }
        } else {
            opponentTaps = Math.max(opponentTaps, total);
            if (opponentTaps >= targetTaps && opponentReachedAt == null) {
                opponentReachedAt = now;
            }
        }
    }

    public boolean someoneReachedTarget() {
        return hostReachedAt != null || opponentReachedAt != null;
    }

    /** Decided: {@code winner} (or {@code null} for a draw) and the XP each player got. */
    public void finish(User winner, int hostXp, int opponentXp, Instant now) {
        if (status != PopBattleStatus.RUNNING) {
            throw new IllegalStateException("Battle " + getId() + " isn't running");
        }
        this.winner = winner;
        this.hostXp = hostXp;
        this.opponentXp = opponentXp;
        this.finishedAt = now;
        this.status = PopBattleStatus.FINISHED;
    }

    public PopBattleTask getTask() {
        return task;
    }

    public User getHost() {
        return host;
    }

    public User getOpponent() {
        return opponent;
    }

    public PopBattleStatus getStatus() {
        return status;
    }

    public int getTargetTaps() {
        return targetTaps;
    }

    public int getDurationSeconds() {
        return durationSeconds;
    }

    public String getJoinCode() {
        return joinCode;
    }

    public Instant getJoinExpiresAt() {
        return joinExpiresAt;
    }

    public Instant getStartsAt() {
        return startsAt;
    }

    public Instant getEndsAt() {
        return endsAt;
    }

    public int getHostTaps() {
        return hostTaps;
    }

    public int getOpponentTaps() {
        return opponentTaps;
    }

    public Instant getHostReachedAt() {
        return hostReachedAt;
    }

    public Instant getOpponentReachedAt() {
        return opponentReachedAt;
    }

    public User getWinner() {
        return winner;
    }

    public Integer getHostXp() {
        return hostXp;
    }

    public Integer getOpponentXp() {
        return opponentXp;
    }

    public Instant getFinishedAt() {
        return finishedAt;
    }
}
