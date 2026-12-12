package com.example.backend.map;

import java.util.Map;

/** What a place on the map is: the map's own categories (`nibiru_pins.json`), in English. */
public enum MapLocationCategory {
    VENUE,
    EXPERIENCE,
    SPORT,
    MUSIC,
    FOOD,
    BAR,
    FASHION,
    PARTNER,
    FACILITY,
    LANDMARK,
    OTHER;

    private static final Map<String, MapLocationCategory> BY_MAP_NAME = Map.of(
            "LOCATII NIBIRU", VENUE,
            "EXPERIENTE", EXPERIENCE,
            "SPORT", SPORT,
            "MUSIC SPOT", MUSIC,
            "FOOD CORNER", FOOD,
            "CAFENEA / BAR", BAR,
            "FASHION STREET", FASHION,
            "PARTENERI", PARTNER,
            "FACILITATI", FACILITY,
            "HARTA", LANDMARK);

    /** The category for a pin's {@code category} in the map file; {@link #OTHER} for one we don't know. */
    public static MapLocationCategory fromMapName(String name) {
        return name == null ? OTHER : BY_MAP_NAME.getOrDefault(name.trim().toUpperCase(), OTHER);
    }
}
