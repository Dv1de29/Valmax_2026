package com.example.backend.task;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ActivityTaskRepository extends JpaRepository<ActivityTask, UUID> {

    List<ActivityTask> findByActiveTrueOrderByTitleAsc();

    Optional<ActivityTask> findByTitle(String title);
}
