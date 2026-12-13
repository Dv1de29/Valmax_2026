package com.example.backend.task;

import java.util.Collection;
import java.util.List;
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

    /** Sessions in those statuses where the user is a joined member, with their tasks (the quest board). */
    @Query("""
            select s from TaskSession s join fetch s.task join s.members m
            where m.user.id = :userId and m.status = com.example.backend.task.TaskSessionMemberStatus.JOINED
              and s.status in :statuses
            """)
    List<TaskSession> findJoinedByMember(UUID userId, Collection<TaskSessionStatus> statuses);

    /** A session, only if that user started it. */
    Optional<TaskSession> findByIdAndCreatedById(UUID id, UUID userId);

    /** Each of these tasks the user has a session of, with that session's status: {@code [taskId, status]} rows. */
    @Query("""
            select s.task.id, s.status from TaskSession s join s.members m
            where m.user.id = :userId and s.task.id in :taskIds
            """)
    List<Object[]> findStatusesForMember(UUID userId, Collection<UUID> taskIds);
}
