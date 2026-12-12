package com.example.backend.task;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PopBattleTaskRepository extends JpaRepository<PopBattleTask, UUID> {

    List<PopBattleTask> findByActiveTrueOrderByTitleAsc();

    Optional<PopBattleTask> findByTitle(String title);
}
