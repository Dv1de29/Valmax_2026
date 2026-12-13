package com.example.backend.task;

import java.time.Instant;
import java.util.Objects;

import com.example.backend.common.persistence.BaseEntity;
import com.example.backend.map.MapLocation;
import com.example.backend.organization.Organization;

import org.hibernate.Hibernate;
import org.hibernate.annotations.ColumnDefault;

import jakarta.persistence.Column;
import jakarta.persistence.DiscriminatorColumn;
import jakarta.persistence.DiscriminatorType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Index;
import jakarta.persistence.Inheritance;
import jakarta.persistence.InheritanceType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Min;

/**
 * Parent of every kind of task: something users can do at the festival, alone or with friends.
 * Users attempt a task through a {@link TaskSession}; completing it awards {@code points} to every member.
 * Every task belongs to an {@link Organization}, whose members will get their own role on it.
 *
 * <p><b>Inheritance (JOINED):</b> the fields here live in {@code tasks}; each subclass adds its own
 * table (e.g. {@code treasure_hunt_tasks}) sharing the same {@code id}. The {@code type} column says which
 * subclass a row is. Queries on {@code Task} (e.g. {@code TaskRepository.findAll}) return the right
 * subclass instances.
 *
 * <p><b>Adding a kind of task:</b> add a {@link TaskType} value, then a subclass with
 * {@code @Entity}, {@code @Table(name = "<kind>_tasks")}, {@code @DiscriminatorValue("<Value>")} and its own
 * fields, and return the type from {@link #getType()}. See {@link TreasureHuntTask}.
 * Keep completion rules out of entities; they go in a service.
 */
@Entity
@Table(name = "tasks", indexes = {
        @Index(name = "idx_tasks_location", columnList = "location_id"),
        @Index(name = "idx_tasks_organization", columnList = "organization_id")})
@Inheritance(strategy = InheritanceType.JOINED)
@DiscriminatorColumn(name = "type", discriminatorType = DiscriminatorType.STRING, length = 30)
public abstract class Task extends BaseEntity {

    @Column(nullable = false, length = 120)
    private String title;

    @Column(length = 2000)
    private String description;

    @Min(0)
    @Column(nullable = false)
    private int points;

    /** Who runs this task. Required: every task belongs to exactly one organization. */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "organization_id", nullable = false)
    private Organization organization;

    /** Where it happens on the map; {@code null} for tasks not tied to a place. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "location_id")
    private MapLocation location;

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

    /** Shown big at the top of the quest board. */
    @ColumnDefault("false")
    @Column(nullable = false)
    private boolean featured;

    /**
     * A hidden quest: players see only a hint (its location) until they complete it, so finding it
     * is part of the quest. The quest board never sends its title or description before that.
     */
    @ColumnDefault("false")
    @Column(nullable = false)
    private boolean secret;

    /** Organizers' rating; {@code null} when not rated. */
    @Enumerated(EnumType.STRING)
    @Column(length = 10)
    private TaskDifficulty difficulty;

    /** Rough time to complete, in minutes; {@code null} when unknown. */
    @Min(1)
    private Integer estimatedMinutes;

    protected Task() {
        // for JPA
    }

    protected Task(String title, int points, Organization organization) {
        this.title = title;
        this.points = points;
        setOrganization(organization);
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

    public Organization getOrganization() {
        return organization;
    }

    /** Moves the task to another organization; it can't be left without one. */
    public void setOrganization(Organization organization) {
        this.organization = Objects.requireNonNull(organization, "A task must belong to an organization");
    }

    public MapLocation getLocation() {
        return location;
    }

    public void setLocation(MapLocation location) {
        this.location = location;
    }

    /**
     * Which kind of task this is. Stored in the {@code type} column by Hibernate (from the
     * subclass's {@code @DiscriminatorValue}), so it can't be changed after creation.
     */
    public abstract TaskType getType();

    /**
     * This task as its concrete subclass. Use it on tasks reached through a lazy relation
     * (e.g. {@code session.getTask()}): Hibernate hands those out as a proxy of {@code Task},
     * which {@code instanceof} / casts to a subclass don't see through.
     *
     * @throws IllegalStateException if the task isn't a {@code type}
     */
    public static <T extends Task> T as(Task task, Class<T> type) {
        Object real = Hibernate.unproxy(task);
        if (!type.isInstance(real)) {
            throw new IllegalStateException("Task " + task.getId() + " is not a " + type.getSimpleName());
        }
        return type.cast(real);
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

    /** Active and inside its optional {@code startsAt}/{@code endsAt} window. */
    public boolean isAvailableAt(Instant now) {
        return active
                && (startsAt == null || !now.isBefore(startsAt))
                && (endsAt == null || now.isBefore(endsAt));
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public boolean isFeatured() {
        return featured;
    }

    public void setFeatured(boolean featured) {
        this.featured = featured;
    }

    public boolean isSecret() {
        return secret;
    }

    public void setSecret(boolean secret) {
        this.secret = secret;
    }

    public TaskDifficulty getDifficulty() {
        return difficulty;
    }

    public void setDifficulty(TaskDifficulty difficulty) {
        this.difficulty = difficulty;
    }

    public Integer getEstimatedMinutes() {
        return estimatedMinutes;
    }

    public void setEstimatedMinutes(Integer estimatedMinutes) {
        this.estimatedMinutes = estimatedMinutes;
    }
}
