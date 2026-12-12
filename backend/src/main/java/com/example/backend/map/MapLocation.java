package com.example.backend.map;

import com.example.backend.common.persistence.BaseEntity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;

/**
 * A place on the festival's own map image.
 *
 * <p>{@code x} and {@code y} are fractions of the image size: 0..1 from the left and top edges.
 * The app multiplies them by the rendered map size, so they stay valid at any resolution.
 */
@Entity
@Table(name = "map_locations")
public class MapLocation extends BaseEntity {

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

    /** Hide from the map without deleting (and without breaking tasks that point here). */
    @Column(nullable = false)
    private boolean active = true;

    protected MapLocation() {
        // for JPA
    }

    public MapLocation(String name, MapLocationCategory category, double x, double y) {
        this.name = name;
        this.category = category;
        this.x = x;
        this.y = y;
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

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }
}
