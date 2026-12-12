package com.example.backend.squad;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import jakarta.persistence.LockModeType;

public interface SquadRepository extends JpaRepository<Squad, UUID> {

    Optional<Squad> findByJoinCode(String joinCode);

    boolean existsByJoinCode(String joinCode);

    /**
     * The squad with its row locked until the transaction ends ({@code SELECT … FOR UPDATE}),
     * so concurrent joins are checked one at a time and can't push it past the member limit.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from Squad s where s.id = :id")
    Optional<Squad> findByIdForUpdate(UUID id);
}
