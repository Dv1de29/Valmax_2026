package com.example.backend.map;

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
import jakarta.validation.constraints.Min;

/**
 * A hidden package on the map, the same one for everyone: the first player to walk up to it collects it and
 * gets {@code rewardXp × multiplier} XP. Crowd-control packages expire; seed ones don't. Its status is never
 * stored: collected (has a collector), expired (past {@code expiresAt}) or active.
 */
@Entity
@Table(name = "map_drops", indexes = @Index(name = "idx_map_drops_collected_by", columnList = "collected_by_id"))
public class MapDrop extends BaseEntity {

    public enum Reason {
        /** Hidden from the start. */
        SEED,
        /** Spawned to pull players away from a crowded spot. */
        BOTTLENECK,
        /** Spawned by an organizer for another reason. */
        ORGANIZER
    }

    public enum Status {
        ACTIVE,
        COLLECTED,
        EXPIRED
    }

    @Column(name = "spot_key", nullable = false, length = 40)
    private String spotKey;

    @Column(name = "area_name", nullable = false, length = 60)
    private String areaName;

    /** 0..100 from the map image's left edge (the map module works in percent). */
    @Column(name = "x_percent", nullable = false)
    private double xPercent;

    @Column(name = "y_percent", nullable = false)
    private double yPercent;

    @Min(0)
    @Column(name = "reward_xp", nullable = false)
    private int rewardXp;

    @Min(1)
    @Column(nullable = false)
    private int multiplier;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Reason reason;

    /** The pin it's hidden near (for "near Nibiru Arena"-style hints). */
    @Column(name = "near_pin_id", length = MapLocation.MAX_PIN_ID_LENGTH)
    private String nearPinId;

    /** {@code null}: never expires. */
    @Column(name = "expires_at")
    private Instant expiresAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "collected_by_id")
    private User collectedBy;

    @Column(name = "collected_at")
    private Instant collectedAt;

    protected MapDrop() {
        // for JPA
    }

    public MapDrop(DropSpot spot, double xPercent, double yPercent, int rewardXp, int multiplier, Reason reason,
            Instant expiresAt) {
        this.spotKey = spot.getKey();
        this.areaName = spot.getAreaName();
        this.nearPinId = spot.getAnchorPinId();
        this.xPercent = xPercent;
        this.yPercent = yPercent;
        this.rewardXp = rewardXp;
        this.multiplier = multiplier;
        this.reason = reason;
        this.expiresAt = expiresAt;
    }

    public Status statusAt(Instant now) {
        if (collectedBy != null) {
            return Status.COLLECTED;
        }
        return expiresAt != null && !now.isBefore(expiresAt) ? Status.EXPIRED : Status.ACTIVE;
    }

    /** What collecting it pays. */
    public int payout() {
        return rewardXp * multiplier;
    }

    /** Collected by {@code player}; only an active package can be collected (the service checks first). */
    public void collect(User player, Instant at) {
        if (collectedBy != null) {
            throw new IllegalStateException("Already collected");
        }
        this.collectedBy = player;
        this.collectedAt = at;
    }

    public String getSpotKey() {
        return spotKey;
    }

    public String getAreaName() {
        return areaName;
    }

    public double getXPercent() {
        return xPercent;
    }

    public double getYPercent() {
        return yPercent;
    }

    public int getRewardXp() {
        return rewardXp;
    }

    public int getMultiplier() {
        return multiplier;
    }

    public Reason getReason() {
        return reason;
    }

    public String getNearPinId() {
        return nearPinId;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public User getCollectedBy() {
        return collectedBy;
    }

    public Instant getCollectedAt() {
        return collectedAt;
    }
}
