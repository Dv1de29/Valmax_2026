package com.example.backend.wheel;

import java.time.Instant;

import org.hibernate.annotations.ColumnDefault;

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
 * A voucher in My prizes: won on the wheel or bought in the shop ({@code source}). The user shows its
 * code (as a QR) to redeem it at {@code location} before {@code expiresAt}. Label, icon and location
 * are copied in, so it stays readable if the wheel or the shop changes. {@code createdAt} is when it
 * was won or bought.
 */
@Entity
@Table(
        name = "won_prizes",
        uniqueConstraints = @UniqueConstraint(name = "uk_won_prizes_voucher_code", columnNames = "voucher_code"),
        indexes = @Index(name = "idx_won_prizes_user", columnList = "user_id"))
public class WonPrize extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    /** Existing rows (from before the shop) are wheel prizes, through the column default. */
    @ColumnDefault("'WHEEL'")
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private PrizeSource source;

    /** The wheel slice's or shop item's id, e.g. {@code free-water} or {@code official-tshirt}. */
    @Column(nullable = false, length = 40)
    private String segmentId;

    @Column(nullable = false, length = 80)
    private String label;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private WheelIcon icon;

    @Column(nullable = false, length = 20)
    private String voucherCode;

    /** Where to redeem it, e.g. {@code Bar Laguna, Beach Stage}. Nullable for prizes won before it existed. */
    @Column(length = 80)
    private String location;

    /** Last moment it can be redeemed. Nullable for prizes won before it existed (they never expire). */
    private Instant expiresAt;

    /** When a stand redeemed it; {@code null} while unused. Set only through {@link #redeem(Instant)}. */
    private Instant usedAt;

    protected WonPrize() {
        // for JPA
    }

    public WonPrize(PrizeSource source, User user, String segmentId, String label, WheelIcon icon, String voucherCode,
            String location, Instant expiresAt) {
        this.source = source;
        this.user = user;
        this.segmentId = segmentId;
        this.label = label;
        this.icon = icon;
        this.voucherCode = voucherCode;
        this.location = location;
        this.expiresAt = expiresAt;
    }

    public VoucherStatus statusAt(Instant now) {
        if (usedAt != null) {
            return VoucherStatus.USED;
        }
        return expiresAt != null && now.isAfter(expiresAt) ? VoucherStatus.EXPIRED : VoucherStatus.ACTIVE;
    }

    /** Marks it used. Only an {@link VoucherStatus#ACTIVE} voucher can be redeemed; the service checks that first. */
    public void redeem(Instant at) {
        if (statusAt(at) != VoucherStatus.ACTIVE) {
            throw new IllegalStateException("Only an active voucher can be redeemed");
        }
        this.usedAt = at;
    }

    public PrizeSource getSource() {
        return source;
    }

    public User getUser() {
        return user;
    }

    public String getSegmentId() {
        return segmentId;
    }

    public String getLabel() {
        return label;
    }

    public WheelIcon getIcon() {
        return icon;
    }

    public String getVoucherCode() {
        return voucherCode;
    }

    public String getLocation() {
        return location;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public Instant getUsedAt() {
        return usedAt;
    }
}
