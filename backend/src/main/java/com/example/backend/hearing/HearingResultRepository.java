package com.example.backend.hearing;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface HearingResultRepository extends JpaRepository<HearingResult, UUID> {

    /** My tests of a check in one cycle (at most one per phase). */
    List<HearingResult> findByUserIdAndTaskIdAndHearingDay(UUID userId, UUID taskId, LocalDate hearingDay);
}
