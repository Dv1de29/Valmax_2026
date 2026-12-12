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

/**
 * One attempt at a {@link Task}. Solo and group tasks work the same way:
 * a solo attempt is a session with one member, a group attempt has several.
 *
 * <p>Joining, inviting and completion rules come later with the task service.
 */
@Entity
@Table(
        name = "task_sessions",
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

    /** Read-only view; change membership through {@link #addMember}. */
    public List<TaskSessionMember> getMembers() {
        return Collections.unmodifiableList(members);
    }
}
