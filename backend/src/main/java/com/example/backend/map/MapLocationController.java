package com.example.backend.map;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.map.dto.MapLocationResponse;

@RestController
@RequestMapping("/api/map/locations")
public class MapLocationController {

    private final MapLocationService locations;

    public MapLocationController(MapLocationService locations) {
        this.locations = locations;
    }

    /** {@code GET /api/map/locations}: every place on the map, e.g. to pick where a task happens. */
    @GetMapping
    public List<MapLocationResponse> list() {
        return locations.list();
    }
}
