package com.example.backend.map;

import com.example.backend.common.persistence.BaseEntity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/**
 * Where hidden packages can appear ({@code drop_spots}), seeded by {@code common/seed/CatalogSeeder}: quiet
 * corners of the festival, the same as the map module's {@code data/dropSpots.ts} (its offline demo). Each sits
 * a little off an anchor pin (offsets in % of the map image), so the package never covers the building;
 * the fallback position is used if the anchor pin is missing.
 */
@Entity
@Table(name = "drop_spots", uniqueConstraints = @UniqueConstraint(name = "uk_drop_spots_spot_key", columnNames = "spot_key"))
public class DropSpot extends BaseEntity {

    @Column(name = "spot_key", nullable = false, length = 40)
    private String key;

    @Column(nullable = false, length = 60)
    private String areaName;

    @Column(nullable = false, length = MapLocation.MAX_PIN_ID_LENGTH)
    private String anchorPinId;

    @Column(nullable = false)
    private double dxPercent;

    @Column(nullable = false)
    private double dyPercent;

    @Column(nullable = false)
    private double fallbackXPercent;

    @Column(nullable = false)
    private double fallbackYPercent;

    /** Gets a package at the start (dev seed). */
    @Column(nullable = false)
    private boolean seed;

    @Column(nullable = false)
    private int position;

    protected DropSpot() {
        // for JPA
    }

    public DropSpot(String key, String areaName, String anchorPinId, double dxPercent, double dyPercent,
            double fallbackXPercent, double fallbackYPercent, boolean seed, int position) {
        this.key = key;
        this.areaName = areaName;
        this.anchorPinId = anchorPinId;
        this.dxPercent = dxPercent;
        this.dyPercent = dyPercent;
        this.fallbackXPercent = fallbackXPercent;
        this.fallbackYPercent = fallbackYPercent;
        this.seed = seed;
        this.position = position;
    }

    public String getKey() {
        return key;
    }

    public String getAreaName() {
        return areaName;
    }

    public String getAnchorPinId() {
        return anchorPinId;
    }

    public double getDxPercent() {
        return dxPercent;
    }

    public double getDyPercent() {
        return dyPercent;
    }

    public double getFallbackXPercent() {
        return fallbackXPercent;
    }

    public double getFallbackYPercent() {
        return fallbackYPercent;
    }

    public boolean isSeed() {
        return seed;
    }

    public int getPosition() {
        return position;
    }
}
