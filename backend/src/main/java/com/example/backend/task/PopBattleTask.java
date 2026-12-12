package com.example.backend.task;

import com.example.backend.organization.Organization;

import jakarta.persistence.Column;
import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

/**
 * A pop-battle variant, created by an organization: two players met in person tap a bubble; the first to
 * {@code targetTaps}, or whoever has more when {@code durationSeconds} run out, wins the task's points
 * (a draw gives both 10%). The battles themselves are {@code battle/PopBattle}; a battle copies these
 * settings when hosted, so editing a variant never changes a battle in progress.
 */
@Entity
@Table(name = "pop_battle_tasks")
@DiscriminatorValue("Pop Battle")
public class PopBattleTask extends Task {

    public static final int MIN_TARGET_TAPS = 5;
    public static final int MAX_TARGET_TAPS = 1000;
    public static final int MIN_DURATION_SECONDS = 5;
    public static final int MAX_DURATION_SECONDS = 120;

    @Min(MIN_TARGET_TAPS)
    @Max(MAX_TARGET_TAPS)
    @Column(nullable = false)
    private int targetTaps;

    @Min(MIN_DURATION_SECONDS)
    @Max(MAX_DURATION_SECONDS)
    @Column(nullable = false)
    private int durationSeconds;

    protected PopBattleTask() {
        // for JPA
    }

    public PopBattleTask(String title, int points, Organization organization, int targetTaps, int durationSeconds) {
        super(title, points, organization);
        this.targetTaps = targetTaps;
        this.durationSeconds = durationSeconds;
        setParticipants(2, 2);
    }

    public int getTargetTaps() {
        return targetTaps;
    }

    public void setTargetTaps(int targetTaps) {
        this.targetTaps = targetTaps;
    }

    public int getDurationSeconds() {
        return durationSeconds;
    }

    public void setDurationSeconds(int durationSeconds) {
        this.durationSeconds = durationSeconds;
    }

    @Override
    public TaskType getType() {
        return TaskType.POP_BATTLE;
    }
}
