package com.example.backend.task;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface TaskRepository extends JpaRepository<Task, UUID> {

    List<Task> findByActiveTrue();

    List<Task> findByActiveTrueOrderByCreatedAtDesc();

    List<Task> findAllByOrderByCreatedAtDesc();

    /** Active QR tasks and activities placed on the map, with their place; the map's quests. */
    @Query("""
            select t from Task t join fetch t.location l
            where t.active = true and l.active = true and type(t) in (QrCodeTask, ActivityTask)
            order by t.title
            """)
    List<Task> findActiveOnMap();
}
