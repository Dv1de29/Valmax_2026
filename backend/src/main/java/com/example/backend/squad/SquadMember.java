package com.example.backend.squad;

import java.time.Instant;

import com.example.backend.common.persistence.BaseEntity;
import com.example.backend.user.User;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/**
 * A user's membership in a {@link Squad}. Create through {@link Squad#addMember}.
 * {@code user_id} is unique: a user is in at most one squad.
 */
@Entity
@Table(
        name = "squad_members",
        uniqueConstraints = @UniqueConstraint(name = "uk_squad_members_user", columnNames = "user_id"),
        indexes = @Index(name = "idx_squad_members_squad", columnList = "squad_id"))
public class SquadMember extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "squad_id", nullable = false)
    private Squad squad;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    protected SquadMember() {
        // for JPA
    }

    SquadMember(Squad squad, User user) {
        this.squad = squad;
        this.user = user;
    }

    public Squad getSquad() {
        return squad;
    }

    public User getUser() {
        return user;
    }

    /** When they joined (the row's creation time). */
    public Instant getJoinedAt() {
        return getCreatedAt();
    }
}
