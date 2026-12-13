package com.example.backend.map;

import java.time.Instant;

import com.example.backend.common.persistence.BaseEntity;
import com.example.backend.user.User;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.Min;

/** A place a player has walked up to on the map (a zone they unlocked), with the pin XP it paid. Once per place. */
@Entity
@Table(name = "map_unlocks",
        uniqueConstraints = @UniqueConstraint(name = "uk_map_unlocks_user_location", columnNames = {"user_id", "location_id"}),
        indexes = @Index(name = "idx_map_unlocks_location", columnList = "location_id"))
public class MapUnlock extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "location_id", nullable = false)
    private MapLocation location;

    @Min(0)
    @Column(name = "xp_awarded", nullable = false)
    private int xpAwarded;

    @Column(name = "unlocked_at", nullable = false)
    private Instant unlockedAt;

    protected MapUnlock() {
        // for JPA
    }

    public MapUnlock(User user, MapLocation location, int xpAwarded, Instant unlockedAt) {
        this.user = user;
        this.location = location;
        this.xpAwarded = xpAwarded;
        this.unlockedAt = unlockedAt;
    }

    public User getUser() {
        return user;
    }

    public MapLocation getLocation() {
        return location;
    }

    public int getXpAwarded() {
        return xpAwarded;
    }

    public Instant getUnlockedAt() {
        return unlockedAt;
    }
}
