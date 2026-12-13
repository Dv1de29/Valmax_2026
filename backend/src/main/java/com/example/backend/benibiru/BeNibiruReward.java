package com.example.backend.benibiru;

import com.example.backend.common.persistence.BaseEntity;
import com.example.backend.user.User;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(
        name = "benibiru_rewards",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_benibiru_rewards_user_cycle_type", columnNames = {"user_id", "cycle_id", "reward_type"}))
public class BeNibiruReward extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 64)
    private String cycleId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private BeNibiruRewardType rewardType;

    @Column(nullable = false, length = 64)
    private String captureId;

    @Column(nullable = false)
    private int coins;

    @Column(nullable = false)
    private int xp;

    protected BeNibiruReward() {
    }

    public BeNibiruReward(User user, String cycleId, BeNibiruRewardType rewardType, String captureId) {
        this.user = user;
        this.cycleId = cycleId;
        this.rewardType = rewardType;
        this.captureId = captureId;
        this.coins = rewardType.getCoins();
        this.xp = rewardType.getXp();
    }

    public User getUser() {
        return user;
    }

    public String getCycleId() {
        return cycleId;
    }

    public BeNibiruRewardType getRewardType() {
        return rewardType;
    }

    public String getCaptureId() {
        return captureId;
    }

    public int getCoins() {
        return coins;
    }

    public int getXp() {
        return xp;
    }
}
