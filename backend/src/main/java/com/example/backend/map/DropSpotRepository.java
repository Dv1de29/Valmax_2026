package com.example.backend.map;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface DropSpotRepository extends JpaRepository<DropSpot, UUID> {

    List<DropSpot> findAllByOrderByPositionAsc();
}
