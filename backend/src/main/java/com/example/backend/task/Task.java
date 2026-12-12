package com.example.backend.task;

import java.time.Instant;

import com.example.backend.common.persistence.BaseEntity;
import com.example.backend.map.MapLocation;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Min;

/**
 * Something users can do at the festival, alone or with friends. Users attempt it
 * through a {@link TaskSession}. Completing it awards {@code points} to every member.
 */
@Entity
@Table(name = "tasks", indexes = @Index(name = "idx_tasks_location", columnList = "location_id"))
public class Task extends BaseEntity {

    @Column(nullable = false, length = 120)
    private String title;

    @Column(length = 2000)
    private String description;

    @Min(0)
    @Column(nullable = false)
    private int points;

    /** Where it happens on the map; {@code null} for tasks not tied to a place. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "location_id")
    private MapLocation location;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private TaskType type = TaskType.GENERIC;

    /** 1/1 for a solo task; e.g. 2/5 for a group task done with friends. */
    @Min(1)
    @Column(nullable = false)
    private int minParticipants = 1;

    @Min(1)
    @Column(nullable = false)
    private int maxParticipants = 1;

    /** Optional availability window; {@code null} means no limit on that side. */
    private Instant startsAt;

    private Instant endsAt;

    @Column(nullable = false)
    private boolean active = true;

    protected Task() {
        // for JPA
    }

    public Task(String title, int points) {
        this.title = title;
        this.points = points;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public int getPoints() {
        return points;
    }

    public void setPoints(int points) {
        this.points = points;
    }

    public MapLocation getLocation() {
        return location;
    }

    public void setLocation(MapLocation location) {
        this.location = location;
    }

    public TaskType getType() {
        return type;
    }

    public void setType(TaskType type) {
        this.type = type;
    }

    public int getMinParticipants() {
        return minParticipants;
    }

    public int getMaxParticipants() {
        return maxParticipants;
    }

    /** Sets both bounds together so min ≤ max always holds. */
    public void setParticipants(int min, int max) {
        if (min < 1 || max < min) {
            throw new IllegalArgumentException("Participants must satisfy 1 <= min <= max");
        }
        this.minParticipants = min;
        this.maxParticipants = max;
    }

    public Instant getStartsAt() {
        return startsAt;
    }

    public void setStartsAt(Instant startsAt) {
        this.startsAt = startsAt;
    }

    public Instant getEndsAt() {
        return endsAt;
    }

    public void setEndsAt(Instant endsAt) {
        this.endsAt = endsAt;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }
}
