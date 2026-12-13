package com.example.backend.wheel;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface WheelSegmentRepository extends JpaRepository<WheelSegment, UUID> {

    /** The wheel, clockwise from the top. */
    List<WheelSegment> findAllByOrderByPositionAsc();
}
