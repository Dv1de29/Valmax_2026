package com.example.backend.task;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

/** Members are saved through their session (cascade), so they have no repository of their own. */
public interface TaskSessionRepository extends JpaRepository<TaskSession, UUID> {
}
