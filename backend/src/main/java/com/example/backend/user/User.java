package com.example.backend.user;

import java.time.Instant;
import java.util.Locale;

import org.hibernate.annotations.ColumnDefault;

import com.example.backend.common.persistence.BaseEntity;
import com.example.backend.organization.Organization;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/**
 * A festival-goer's account. Table is {@code users}: {@code user} is reserved in PostgreSQL.
 *
 * <p>{@code email} and {@code username} are stored lowercase so uniqueness is case-insensitive.
 * Never expose this entity from a controller; map it to a response record (no password hash).
 */
@Entity
@Table(name = "users", indexes = @Index(name = "idx_users_organization", columnList = "organization_id"))
public class User extends BaseEntity {

    @Column(nullable = false, unique = true, length = 254)
    private String email;

    /** Public handle used to find and add friends; letters, digits, dots and underscores. */
    @Column(nullable = false, unique = true, length = 30)
    private String username;

    /** BCrypt hash. Never the raw password. */
    @Column(nullable = false, length = 100)
    private String passwordHash;

    @Column(nullable = false, length = 60)
    private String displayName;

    @Column(length = 500)
    private String avatarUrl;

    /** Kept in step with {@link #organization}; change it only through {@link #setOrganization} / {@link #setAdmin}. */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private UserRole role = UserRole.USER;

    /** Last prize-wheel spin; {@code null} if never. The once-a-day rule lives in {@code WheelService}. */
    private Instant lastSpinAt;

    /**
     * The organization this account works for; {@code null} for regular festival-goers.
     * At most one. Their abilities on that organization's tasks come from this link.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "organization_id")
    private Organization organization;

    /** Welcome balance for the festival; keep it equal to the {@code coins} column default below. */
    public static final int STARTING_COINS = 1000;

    /** Coins to spend in the shop. Existing rows get {@link #STARTING_COINS} through the column default. */
    @ColumnDefault("1000")
    @Column(nullable = false)
    private int coins = STARTING_COINS;

    /** Experience points. Level and wristband follow from it ({@link PlayerLevels}). Only grows, via {@code XpService.award}. */
    @ColumnDefault("0")
    @Column(nullable = false)
    private int xp;

    public static final int MAX_HYPE = 5;

    /** Hype, 0 to {@link #MAX_HYPE} stars (shown on Home). */
    @ColumnDefault("0")
    @Column(nullable = false)
    private int hypeLevel;

    /** Dynamic festival archetype persisted for profile display, friends, and leaderboards. */
    @Enumerated(EnumType.STRING)
    @ColumnDefault("'ROOKIE'")
    @Column(nullable = false, length = 30)
    private ProfileArchetype profileType = ProfileArchetype.ROOKIE;

    protected User() {
        // for JPA
    }

    public User(String email, String username, String passwordHash, String displayName) {
        setEmail(email);
        setUsername(username);
        this.passwordHash = passwordHash;
        this.displayName = displayName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email.trim().toLowerCase(Locale.ROOT);
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username.trim().toLowerCase(Locale.ROOT);
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public String getDisplayName() {
        return displayName;
    }

    public void setDisplayName(String displayName) {
        this.displayName = displayName;
    }

    public String getAvatarUrl() {
        return avatarUrl;
    }

    public void setAvatarUrl(String avatarUrl) {
        this.avatarUrl = avatarUrl;
    }

    public UserRole getRole() {
        return role;
    }

    public Instant getLastSpinAt() {
        return lastSpinAt;
    }

    public void recordSpin(Instant at) {
        this.lastSpinAt = at;
    }

    public int getCoins() {
        return coins;
    }

    /** Takes {@code amount} coins. The caller checks the balance first; going below zero is a bug. */
    public void spendCoins(int amount) {
        if (amount < 0 || amount > coins) {
            throw new IllegalStateException("Can't spend " + amount + " of " + coins + " coins");
        }
        this.coins -= amount;
    }

    public void addCoins(int amount) {
        if (amount < 0) {
            throw new IllegalArgumentException("Coins can only be added, got " + amount);
        }
        this.coins += amount;
    }

    /**
     * Makes the user an admin or takes it away. {@link UserRole#ORGANIZATION_MEMBER} isn't set
     * here: it follows {@link #setOrganization}.
     */
    public void setAdmin(boolean admin) {
        this.role = admin ? UserRole.ADMIN : roleFromOrganization();
    }

    public Organization getOrganization() {
        return organization;
    }

    /**
     * Joins {@code organization}, replacing any previous one; {@code null} leaves it. The role
     * follows: {@code ORGANIZATION_MEMBER} while in one, {@code USER} otherwise ({@code ADMIN} stays).
     * The new role reaches the access token at the next refresh (within 15 minutes).
     */
    public void setOrganization(Organization organization) {
        this.organization = organization;
        if (role != UserRole.ADMIN) {
            this.role = roleFromOrganization();
        }
    }

    private UserRole roleFromOrganization() {
        return organization != null ? UserRole.ORGANIZATION_MEMBER : UserRole.USER;
    }

    public boolean isMemberOf(Organization other) {
        return organization != null && other != null && organization.getId().equals(other.getId());
    }

    public int getXp() {
        return xp;
    }

    /** Raises the total. Award XP through {@code leaderboard/XpService.award}, which also counts it for the day. */
    public void addXp(int amount) {
        if (amount < 0) {
            throw new IllegalArgumentException("XP can only be added, got " + amount);
        }
        this.xp += amount;
    }

    public int getHypeLevel() {
        return hypeLevel;
    }

    public ProfileArchetype getProfileType() {
        return profileType != null ? profileType : ProfileArchetype.ROOKIE;
    }

    public void setProfileType(ProfileArchetype profileType) {
        this.profileType = profileType != null ? profileType : ProfileArchetype.ROOKIE;
    }

    public void setHypeLevel(int hypeLevel) {
        if (hypeLevel < 0 || hypeLevel > MAX_HYPE) {
            throw new IllegalArgumentException("Hype is 0 to " + MAX_HYPE + ", got " + hypeLevel);
        }
        this.hypeLevel = hypeLevel;
    }
}
