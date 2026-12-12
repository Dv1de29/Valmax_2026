package com.example.backend.map.dto;

import com.example.backend.map.MapLocation;
import com.example.backend.map.MapLocationCategory;

/**
 * A place on the map.
 *
 * @param pinId the pin's id in the app's map file ({@code A}, {@code E_kart}, …): what tasks are placed by
 * @param x     0..1 from the image's left edge
 * @param y     0..1 from the image's top edge
 */
public record MapLocationResponse(String pinId, String name, MapLocationCategory category, double x, double y) {

    public static MapLocationResponse from(MapLocation location) {
        return new MapLocationResponse(location.getPinId(), location.getName(), location.getCategory(),
                location.getX(), location.getY());
    }
}
