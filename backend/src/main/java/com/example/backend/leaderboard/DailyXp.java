package com.example.backend.leaderboard;

import java.time.LocalDate;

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

/**
 * XP one player earned on one festival day ({@code Europe/Bucharest} midnight to midnight): the daily
 * leaderboard. Written only by {@link XpService#award}, alongside the player's total ({@code users.xp}).
 */
@Entity
@Table(name = "daily_xp",
        uniqueConstraints = @UniqueConstraint(name = "uk_daily_xp_user_festival_day", columnNames = {"user_id", "festival_day"}),
        indexes = @Index(name = "idx_daily_xp_festival_day", columnList = "festival_day"))
public class DailyXp extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    /** {@code festival_day}: {@code day} is a reserved word in H2. */
    @Column(name = "festival_day", nullable = false)
    private LocalDate day;

    @Min(0)
    @Column(nullable = false)
    private int xp;

    protected DailyXp() {
        // for JPA
    }

    public DailyXp(User user, LocalDate day) {
        this.user = user;
        this.day = day;
    }

    public void addXp(int amount) {
        if (amount < 0) {
            throw new IllegalArgumentException("XP can only be added, got " + amount);
        }
        this.xp += amount;
    }

    public User getUser() {
        return user;
    }

    public LocalDate getDay() {
        return day;
    }

    public int getXp() {
        return xp;
    }
}
