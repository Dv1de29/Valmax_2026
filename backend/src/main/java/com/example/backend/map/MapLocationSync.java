package com.example.backend.map;

import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Keeps {@code map_locations} equal to the map's pins on every start: {@code map/nibiru_pins.json} on the
 * classpath, a copy of the app's {@code Valmax/src/modules/valmax-map/assets/nibiru_pins.json} (copy it over
 * when the map changes). Pins are matched by {@code pinId}: new ones are added, existing ones updated, and
 * ones no longer in the file are deactivated, never deleted, so tasks pointing at them keep working.
 *
 * <p>Runs before the dev seed, which places its demo tasks on these pins.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10) // after the dev schema fixes (common/dev/EnumColumnFix)
public class MapLocationSync implements ApplicationRunner {

    static final String PINS_FILE = "map/nibiru_pins.json";

    /**
     * Pin XP by kind of pin, the same as the map module's {@code UNLOCK_XP} ({@code config.ts}): entrances
     * ({@code acces_*}) give none, landmarks ({@code tier: primary}) 250, every other spot 75.
     */
    static final int GATE_XP = 0;
    static final int LANDMARK_XP = 250;
    static final int SPOT_XP = 75;

    private static final Logger log = LoggerFactory.getLogger(MapLocationSync.class);

    private final MapLocationRepository locations;
    private final JsonMapper json;

    public MapLocationSync(MapLocationRepository locations, JsonMapper json) {
        this.locations = locations;
        this.json = json;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) throws IOException {
        Map<String, MapLocation> existing = locations.findAll().stream()
                .collect(Collectors.toMap(MapLocation::getPinId, Function.identity()));
        Map<String, MapLocation> seen = new HashMap<>();
        for (JsonNode pin : readPins()) {
            String pinId = pin.path("id").asString();
            if (pinId.isBlank() || pinId.length() > MapLocation.MAX_PIN_ID_LENGTH || seen.containsKey(pinId)) {
                continue;
            }
            seen.put(pinId, apply(existing.get(pinId), pinId, pin));
        }
        existing.values().stream()
                .filter(location -> !seen.containsKey(location.getPinId()))
                .forEach(location -> location.setActive(false));
        locations.saveAll(seen.values());
        log.info("Map locations: {} pins in sync", seen.size());
    }

    private JsonNode readPins() throws IOException {
        try (InputStream in = new ClassPathResource(PINS_FILE).getInputStream()) {
            return json.readTree(in).path("pins");
        }
    }

    /** Creates or updates the location for one pin from the file. */
    private static MapLocation apply(MapLocation location, String pinId, JsonNode pin) {
        String name = truncate(pin.path("name").asString(pinId), 100);
        MapLocationCategory category = MapLocationCategory.fromMapName(pin.path("category").asString(null));
        double x = clamp(pin.path("xPercent").asDouble() / 100);
        double y = clamp(pin.path("yPercent").asDouble() / 100);
        int unlockXp = unlockXp(pinId, pin.path("tier").asString(""));
        if (location == null) {
            MapLocation created = new MapLocation(pinId, name, category, x, y);
            created.setUnlockXp(unlockXp);
            return created;
        }
        location.setUnlockXp(unlockXp);
        location.setName(name);
        location.setCategory(category);
        location.setX(x);
        location.setY(y);
        location.setActive(true);
        return location;
    }

    private static int unlockXp(String pinId, String tier) {
        if (pinId.startsWith("acces_")) {
            return GATE_XP;
        }
        return "primary".equals(tier) ? LANDMARK_XP : SPOT_XP;
    }

    private static double clamp(double fraction) {
        return Math.max(0, Math.min(1, fraction));
    }

    private static String truncate(String text, int max) {
        return text.length() <= max ? text : text.substring(0, max);
    }
}
