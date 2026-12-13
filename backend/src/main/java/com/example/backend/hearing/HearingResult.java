package com.example.backend.hearing;

import java.time.Instant;
import java.time.LocalDate;

import com.example.backend.common.persistence.BaseEntity;
import com.example.backend.task.HearingCheckTask;
import com.example.backend.task.TaskSession;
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
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;

/**
 * One hearing test a player took: its score and the cycle it belongs to ({@link HearingSchedule}). One per
 * player, check, cycle and phase.
 */
@Entity
@Table(name = "hearing_results",
        uniqueConstraints = @UniqueConstraint(name = "uk_hearing_results_user_task_day_phase",
                columnNames = {"user_id", "task_id", "hearing_day", "phase"}),
        indexes = {
                @Index(name = "idx_hearing_results_task", columnList = "task_id"),
                @Index(name = "idx_hearing_results_session", columnList = "session_id")})
public class HearingResult extends BaseEntity {

    public static final double MIN_SCORE = -30;
    public static final double MAX_SCORE = 20;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "task_id", nullable = false)
    private HearingCheckTask task;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private HearingPhase phase;

    /**
     * The speech reception threshold in dB SNR: how loud the voice had to be compared with the noise for the
     * player to get half of the digit triplets right. Lower is better.
     */
    @DecimalMin("-30")
    @DecimalMax("20")
    @Column(nullable = false)
    private double score;

    @Column(nullable = false)
    private boolean headphones;

    /** The cycle's day (the day its 12:00 start falls on); {@code day} is reserved in H2. */
    @Column(name = "hearing_day", nullable = false)
    private LocalDate hearingDay;

    @Column(nullable = false)
    private Instant recordedAt;

    /** The completed task session that paid the reward; set on the "after" test only. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "session_id")
    private TaskSession session;

    protected HearingResult() {
        // for JPA
    }

    public HearingResult(User user, HearingCheckTask task, HearingPhase phase, double score, boolean headphones,
            LocalDate hearingDay, Instant recordedAt) {
        this.user = user;
        this.task = task;
        this.phase = phase;
        this.score = score;
        this.headphones = headphones;
        this.hearingDay = hearingDay;
        this.recordedAt = recordedAt;
    }

    public User getUser() {
        return user;
    }

    public HearingCheckTask getTask() {
        return task;
    }

    public HearingPhase getPhase() {
        return phase;
    }

    public double getScore() {
        return score;
    }

    public boolean isHeadphones() {
        return headphones;
    }

    public LocalDate getHearingDay() {
        return hearingDay;
    }

    public Instant getRecordedAt() {
        return recordedAt;
    }

    public TaskSession getSession() {
        return session;
    }

    public void setSession(TaskSession session) {
        this.session = session;
    }
}
