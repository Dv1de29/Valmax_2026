package com.example.backend.map;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.error.ApiException;
import com.example.backend.map.dto.MapLocationResponse;

/** The map's places: listing them, and turning a {@code pinId} from a request into the place a task points at. */
@Service
public class MapLocationService {

    private final MapLocationRepository locations;

    public MapLocationService(MapLocationRepository locations) {
        this.locations = locations;
    }

    /** Every place on the map, by name. */
    @Transactional(readOnly = true)
    public List<MapLocationResponse> list() {
        return locations.findByActiveTrueOrderByNameAsc().stream().map(MapLocationResponse::from).toList();
    }

    /**
     * The place for a task: {@code null} when {@code pinId} is null or blank (the task isn't tied to a place),
     * 400 {@code unknown_location} when no active pin has that id.
     */
    @Transactional(readOnly = true)
    public MapLocation resolveForTask(String pinId) {
        if (pinId == null || pinId.isBlank()) {
            return null;
        }
        return locations.findByPinId(pinId.trim())
                .filter(MapLocation::isActive)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "unknown_location",
                        "There's no place '" + pinId.trim() + "' on the map."));
    }
}
