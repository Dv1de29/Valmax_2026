package com.example.backend.task;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

import com.example.backend.common.persistence.BaseEntity;
import com.example.backend.user.User;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/**
 * One attempt at a {@link Task}. Solo and group tasks work the same way:
 * a solo attempt is a session with one member, a group attempt has several.
 *
 * <p>Joining, inviting and completion rules come later with the task service.
 */
@Entity
@Table(
        name = "task_sessions",
        uniqueConstraints = @UniqueConstraint(name = "uk_task_sessions_claim_code", columnNames = "claim_code"),
        indexes = {
            @Index(name = "idx_task_sessions_task", columnList = "task_id"),
            @Index(name = "idx_task_sessions_created_by", columnList = "created_by_id")
        })
public class TaskSession extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "task_id", nullable = false)
    private Task task;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "created_by_id", nullable = false)
    private User createdBy;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TaskSessionStatus status = TaskSessionStatus.OPEN;

    private Instant startedAt;

    private Instant completedAt;

    /**
     * One-time code in the player's QR for tasks a staff member confirms (activities). Random, so it
     * can't be guessed from ids; cleared once used. {@code null} for tasks without a claim.
     */
    @Column(length = 64)
    private String claimCode;

    /** When {@link #claimCode} stops working; the player then starts again for a fresh code. */
    private Instant claimExpiresAt;

    /** The organization member who confirmed it; {@code null} for self-completed tasks (QR). */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "validated_by_id")
    private User validatedBy;

    /** XP the player got, and the squad multiplier behind it; set when completed. */
    private Integer xpAwarded;

    private Double multiplierApplied;

    /** Saved and deleted together with the session. */
    @OneToMany(mappedBy = "session", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<TaskSessionMember> members = new ArrayList<>();

    protected TaskSession() {
        // for JPA
    }

    /** A new session for {@code task}; its creator is added as the first member, already joined. */
    public TaskSession(Task task, User createdBy) {
        this.task = task;
        this.createdBy = createdBy;
        addMember(createdBy, TaskSessionMemberStatus.JOINED);
    }

    /** Adds a member; keeps both sides of the relation in sync. */
    public TaskSessionMember addMember(User user, TaskSessionMemberStatus memberStatus) {
        TaskSessionMember member = new TaskSessionMember(this, user, memberStatus);
        members.add(member);
        return member;
    }

    public Task getTask() {
        return task;
    }

    public User getCreatedBy() {
        return createdBy;
    }

    public TaskSessionStatus getStatus() {
        return status;
    }

    public void setStatus(TaskSessionStatus status) {
        this.status = status;
    }

    public Instant getStartedAt() {
        return startedAt;
    }

    public void setStartedAt(Instant startedAt) {
        this.startedAt = startedAt;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }

    public void setCompletedAt(Instant completedAt) {
        this.completedAt = completedAt;
    }

    /** Gives the session a fresh claim code (replacing any older one). */
    public void issueClaim(String code, Instant expiresAt) {
        this.claimCode = code;
        this.claimExpiresAt = expiresAt;
    }

    public boolean isClaimValidAt(Instant now) {
        return claimCode != null && claimExpiresAt != null && now.isBefore(claimExpiresAt);
    }

    /** Marks it completed with the reward paid; a used claim code stops working. */
    public void complete(Instant at, User validatedBy, int xpAwarded, double multiplierApplied) {
        if (status == TaskSessionStatus.COMPLETED) {
            throw new IllegalStateException("Session " + getId() + " is already completed");
        }
        this.status = TaskSessionStatus.COMPLETED;
        if (startedAt == null) {
            this.startedAt = at;
        }
        this.completedAt = at;
        this.validatedBy = validatedBy;
        this.xpAwarded = xpAwarded;
        this.multiplierApplied = multiplierApplied;
        this.claimCode = null;
        this.claimExpiresAt = null;
    }

    public String getClaimCode() {
        return claimCode;
    }

    public Instant getClaimExpiresAt() {
        return claimExpiresAt;
    }

    public User getValidatedBy() {
        return validatedBy;
    }

    public Integer getXpAwarded() {
        return xpAwarded;
    }

    public Double getMultiplierApplied() {
        return multiplierApplied;
    }

    /** Read-only view; change membership through {@link #addMember}. */
    public List<TaskSessionMember> getMembers() {
        return Collections.unmodifiableList(members);
    }
}
