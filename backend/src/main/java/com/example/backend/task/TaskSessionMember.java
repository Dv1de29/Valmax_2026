package com.example.backend.task;

import java.time.Instant;

import com.example.backend.common.persistence.BaseEntity;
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
 * A user's place in a {@link TaskSession}. Create through {@link TaskSession#addMember}.
 * Only accepted friends may be invited (enforced in the service, later).
 */
@Entity
@Table(
        name = "task_session_members",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_task_session_members_session_user", columnNames = {"session_id", "user_id"}),
        // session_id lookups use the unique constraint's index.
        indexes = @Index(name = "idx_task_session_members_user", columnList = "user_id"))
public class TaskSessionMember extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "session_id", nullable = false)
    private TaskSession session;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TaskSessionMemberStatus status;

    /** When the user joined; {@code null} while only invited. */
    private Instant joinedAt;

    protected TaskSessionMember() {
        // for JPA
    }

    TaskSessionMember(TaskSession session, User user, TaskSessionMemberStatus status) {
        this.session = session;
        this.user = user;
        this.status = status;
        if (status == TaskSessionMemberStatus.JOINED) {
            this.joinedAt = Instant.now();
        }
    }

    public TaskSession getSession() {
        return session;
    }

    public User getUser() {
        return user;
    }

    public TaskSessionMemberStatus getStatus() {
        return status;
    }

    public void setStatus(TaskSessionMemberStatus status) {
        this.status = status;
    }

    public Instant getJoinedAt() {
        return joinedAt;
    }

    public void setJoinedAt(Instant joinedAt) {
        this.joinedAt = joinedAt;
    }
}
