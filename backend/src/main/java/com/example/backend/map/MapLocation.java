package com.example.backend.map;

import org.hibernate.annotations.ColumnDefault;

import com.example.backend.common.persistence.BaseEntity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;

/**
 * A place on the festival map: one pin of the app's map file ({@code nibiru_pins.json}), kept in sync by
 * {@link MapLocationSync}. Tasks point here ({@code tasks.location_id}).
 *
 * <p>{@code pinId} is the pin's id in that file ({@code A}, {@code B}, {@code E_kart}, {@code acces_N}, …), the
 * key the app's map uses, so a task's place shows on the right pin. {@code x} and {@code y} are fractions of
 * the image size: 0..1 from the left and top edges.
 */
@Entity
@Table(name = "map_locations", uniqueConstraints = @UniqueConstraint(name = "uk_map_locations_pin_id", columnNames = "pin_id"))
public class MapLocation extends BaseEntity {

    public static final int MAX_PIN_ID_LENGTH = 40;

    @Column(name = "pin_id", nullable = false, length = MAX_PIN_ID_LENGTH)
    private String pinId;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(length = 2000)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private MapLocationCategory category;

    @DecimalMin("0.0")
    @DecimalMax("1.0")
    @Column(nullable = false)
    private double x;

    @DecimalMin("0.0")
    @DecimalMax("1.0")
    @Column(nullable = false)
    private double y;

    /** Pin XP for walking up to this place the first time (see {@code MapUnlockService}); set by the sync. */
    @ColumnDefault("0")
    @Min(0)
    @Column(name = "unlock_xp", nullable = false)
    private int unlockXp;

    /** Hidden from the map without deleting (and without breaking tasks that point here). */
    @Column(nullable = false)
    private boolean active = true;

    protected MapLocation() {
        // for JPA
    }

    public MapLocation(String pinId, String name, MapLocationCategory category, double x, double y) {
        this.pinId = pinId;
        this.name = name;
        this.category = category;
        this.x = x;
        this.y = y;
    }

    public String getPinId() {
        return pinId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public MapLocationCategory getCategory() {
        return category;
    }

    public void setCategory(MapLocationCategory category) {
        this.category = category;
    }

    public double getX() {
        return x;
    }

    public void setX(double x) {
        this.x = x;
    }

    public double getY() {
        return y;
    }

    public void setY(double y) {
        this.y = y;
    }

    public int getUnlockXp() {
        return unlockXp;
    }

    public void setUnlockXp(int unlockXp) {
        this.unlockXp = unlockXp;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }
}
