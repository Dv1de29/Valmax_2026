package com.example.backend.task;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface HearingCheckTaskRepository extends JpaRepository<HearingCheckTask, UUID> {

    Optional<HearingCheckTask> findByTitle(String title);
}
