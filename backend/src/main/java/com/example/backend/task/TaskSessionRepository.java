package com.example.backend.task;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

/** Members are saved through their session (cascade), so they have no repository of their own. */
public interface TaskSessionRepository extends JpaRepository<TaskSession, UUID> {

    /** Whether {@code userId} is a member of a session of {@code taskId} with that status (e.g. COMPLETED). */
    @Query("""
            select count(s) > 0 from TaskSession s join s.members m
            where s.task.id = :taskId and m.user.id = :userId and s.status = :status
            """)
    boolean existsByTaskAndMemberWithStatus(UUID taskId, UUID userId, TaskSessionStatus status);

    /** The session holding this claim code (codes are cleared once used). */
    Optional<TaskSession> findByClaimCode(String claimCode);

    /** The player's latest session of a task in that status, e.g. an activity still waiting for staff. */
    Optional<TaskSession> findFirstByTaskIdAndCreatedByIdAndStatusOrderByCreatedAtDesc(
            UUID taskId, UUID userId, TaskSessionStatus status);

    /** A session, only if that user started it. */
    Optional<TaskSession> findByIdAndCreatedById(UUID id, UUID userId);
}
