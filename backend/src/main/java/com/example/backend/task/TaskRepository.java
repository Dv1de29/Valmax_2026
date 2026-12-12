package com.example.backend.task;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface TaskRepository extends JpaRepository<Task, UUID> {

    List<Task> findByActiveTrue();

    List<Task> findByActiveTrueOrderByCreatedAtDesc();

    List<Task> findAllByOrderByCreatedAtDesc();
}
