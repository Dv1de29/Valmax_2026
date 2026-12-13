package com.example.backend.map;

import java.util.List;

/**
 * Where hidden packages can appear: quiet corners of the festival, the same as the map module's
 * {@code data/dropSpots.ts}. Each sits a little off an anchor pin (offsets in % of the map image), so the
 * package marker never covers the building; {@code fallback} is used if the anchor pin is missing.
 */
public final class DropSpots {

    public record Spot(String key, String areaName, String anchorPinId, double dxPercent, double dyPercent,
            double fallbackXPercent, double fallbackYPercent) {
    }

    public static final List<Spot> ALL = List.of(
            new Spot("planet-park", "PLANET PARK", "G", -7.2, 6.8, 33.5, 58.5),
            new Spot("zone-c", "ZONE C // BERĂRIA", "C", 1.6, -3.6, 16.8, 37.5),
            new Spot("funfair", "FUNFAIR // ZONE F", "F", 3.6, -1.2, 22.7, 27.3),
            new Spot("east-strip", "LIDL // EAST STRIP", "food_E", 1.6, 4.2, 69.3, 28.1),
            new Spot("big-top", "BIG TOP", "big_top", 3.2, -2.4, 35.4, 68.6),
            new Spot("lidl", "MAGAZIN LIDL", "P_E", -2.4, 3.4, 65.0, 14.1));

    /** Packages hidden from the start (dev seed). */
    public static final List<String> SEED_KEYS = List.of("planet-park", "funfair", "east-strip");

    private DropSpots() {
    }
}
