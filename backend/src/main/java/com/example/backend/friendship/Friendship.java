package com.example.backend.friendship;

import java.time.Instant;
import java.util.UUID;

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
 * The relationship between two users: one row per pair, whatever its status.
 *
 * <p>The pair is stored ordered ({@code userA} has the smaller id), so with the unique
 * constraint A→B and B→A can never both exist. {@code requestedBy} remembers who asked.
 * Create rows with {@link #request(User, User)}, never by setting the users directly.
 */
@Entity
@Table(
        name = "friendships",
        uniqueConstraints = @UniqueConstraint(name = "uk_friendships_pair", columnNames = {"user_a_id", "user_b_id"}),
        // user_a_id lookups use the unique constraint's index.
        indexes = @Index(name = "idx_friendships_user_b", columnList = "user_b_id"))
public class Friendship extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_a_id", nullable = false)
    private User userA;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_b_id", nullable = false)
    private User userB;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "requested_by_id", nullable = false)
    private User requestedBy;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private FriendshipStatus status = FriendshipStatus.PENDING;

    /** When the other user accepted or declined. */
    private Instant respondedAt;

    protected Friendship() {
        // for JPA
    }

    /** A pending request from {@code from} to {@code to}. Both users must already be saved. */
    public static Friendship request(User from, User to) {
        if (from.getId() == null || to.getId() == null) {
            throw new IllegalArgumentException("Both users must be saved before they can be friends");
        }
        if (from.getId().equals(to.getId())) {
            throw new IllegalArgumentException("A user can't befriend themselves");
        }
        Friendship friendship = new Friendship();
        boolean fromFirst = from.getId().compareTo(to.getId()) < 0;
        friendship.userA = fromFirst ? from : to;
        friendship.userB = fromFirst ? to : from;
        friendship.requestedBy = from;
        return friendship;
    }

    public User getUserA() {
        return userA;
    }

    public User getUserB() {
        return userB;
    }

    public User getRequestedBy() {
        return requestedBy;
    }

    public FriendshipStatus getStatus() {
        return status;
    }

    public Instant getRespondedAt() {
        return respondedAt;
    }

    // --- State changes (the only way status moves; callers check who may do what) ---

    /** The addressee accepted. */
    public void accept(Instant now) {
        status = FriendshipStatus.ACCEPTED;
        respondedAt = now;
    }

    /** The addressee declined; either user may send a new request later ({@link #reopen}). */
    public void decline(Instant now) {
        status = FriendshipStatus.DECLINED;
        respondedAt = now;
    }

    /** A new request on a previously declined pair, now sent by {@code from}. */
    public void reopen(User from) {
        requestedBy = from;
        status = FriendshipStatus.PENDING;
        respondedAt = null;
    }

    // --- Queries relative to one of the two users ---

    public boolean involves(UUID userId) {
        return userA.getId().equals(userId) || userB.getId().equals(userId);
    }

    public boolean isRequestedBy(UUID userId) {
        return requestedBy.getId().equals(userId);
    }

    /** The user in this pair who isn't {@code userId}. */
    public User otherUser(UUID userId) {
        return userA.getId().equals(userId) ? userB : userA;
    }
}
