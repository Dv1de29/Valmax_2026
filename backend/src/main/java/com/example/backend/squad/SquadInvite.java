package com.example.backend.squad;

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
 * A pending invitation for {@code invitee} to join {@code squad}. Invites only exist while pending:
 * accepting or declining deletes the row (so there's no status column). One invite per user per
 * squad; joining any squad deletes the user's other invites.
 */
@Entity
@Table(
        name = "squad_invites",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_squad_invites_squad_invitee", columnNames = {"squad_id", "invitee_id"}),
        indexes = @Index(name = "idx_squad_invites_invitee", columnList = "invitee_id"))
public class SquadInvite extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "squad_id", nullable = false)
    private Squad squad;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "invitee_id", nullable = false)
    private User invitee;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "invited_by_id", nullable = false)
    private User invitedBy;

    protected SquadInvite() {
        // for JPA
    }

    public SquadInvite(Squad squad, User invitee, User invitedBy) {
        this.squad = squad;
        this.invitee = invitee;
        this.invitedBy = invitedBy;
    }

    public Squad getSquad() {
        return squad;
    }

    public User getInvitee() {
        return invitee;
    }

    public User getInvitedBy() {
        return invitedBy;
    }
}
