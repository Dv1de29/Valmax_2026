package com.example.backend.map;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface MapLocationRepository extends JpaRepository<MapLocation, UUID> {

    List<MapLocation> findByActiveTrueOrderByNameAsc();

    Optional<MapLocation> findByPinId(String pinId);

    long countByActiveTrue();
}
