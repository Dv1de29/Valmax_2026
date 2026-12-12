package com.example.backend.wheel;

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
 * A prize a user won on the wheel, with the voucher code they show to redeem it.
 * The slice's label and icon are copied in, so the prize stays readable if the wheel changes.
 * {@code createdAt} is when it was won.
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

    /** The wheel slice's id, e.g. {@code free-water}. */
    @Column(nullable = false, length = 40)
    private String segmentId;

    @Column(nullable = false, length = 80)
    private String label;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private WheelIcon icon;

    @Column(nullable = false, length = 20)
    private String voucherCode;

    protected WonPrize() {
        // for JPA
    }

    public WonPrize(User user, String segmentId, String label, WheelIcon icon, String voucherCode) {
        this.user = user;
        this.segmentId = segmentId;
        this.label = label;
        this.icon = icon;
        this.voucherCode = voucherCode;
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
}
