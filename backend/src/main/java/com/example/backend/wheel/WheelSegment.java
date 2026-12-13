package com.example.backend.wheel;

import com.example.backend.common.persistence.BaseEntity;
import com.example.backend.prize.PrizeIcon;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.Min;

/**
 * One slice of the prize wheel ({@code wheel_segments}), seeded by {@code common/seed/CatalogSeeder}.
 * {@code code} is the id the app and won prizes use ({@code WonPrize.segmentId}).
 */
@Entity
@Table(name = "wheel_segments", uniqueConstraints = @UniqueConstraint(name = "uk_wheel_segments_code", columnNames = "code"))
public class WheelSegment extends BaseEntity {

    @Column(nullable = false, length = 40)
    private String code;

    @Column(nullable = false, length = 80)
    private String label;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private PrizeIcon icon;

    /** Relative chance of landing on it (out of the sum of all weights). */
    @Min(0)
    @Column(nullable = false)
    private int weight;

    /** The stand that honours the voucher; {@code null} for "better luck next time". */
    @Column(length = 120)
    private String location;

    /** The voucher lasts until midnight this many days from the win (1 = until tonight). */
    @Min(0)
    @Column(nullable = false)
    private int validDays;

    /** Clockwise order from the top, 0-based. */
    @Column(nullable = false)
    private int position;

    protected WheelSegment() {
        // for JPA
    }

    public WheelSegment(String code, String label, PrizeIcon icon, int weight, String location, int validDays, int position) {
        this.code = code;
        this.label = label;
        this.icon = icon;
        this.weight = weight;
        this.location = location;
        this.validDays = validDays;
        this.position = position;
    }

    /** The clover slice is "better luck next time": nothing to save. */
    public boolean isPrize() {
        return icon != PrizeIcon.CLOVER;
    }

    public String getCode() {
        return code;
    }

    public String getLabel() {
        return label;
    }

    public PrizeIcon getIcon() {
        return icon;
    }

    public int getWeight() {
        return weight;
    }

    public String getLocation() {
        return location;
    }

    public int getValidDays() {
        return validDays;
    }

    public int getPosition() {
        return position;
    }
}
