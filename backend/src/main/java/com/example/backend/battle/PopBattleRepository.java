package com.example.backend.battle;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import jakarta.persistence.LockModeType;

public interface PopBattleRepository extends JpaRepository<PopBattle, UUID> {

    Optional<PopBattle> findByJoinCode(String joinCode);

    /** The battle with its row locked until the transaction ends: tap reports and finishing run one at a time. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from PopBattle b where b.id = :id")
    Optional<PopBattle> findByIdForUpdate(UUID id);

    /** How many battles the user played (host or opponent) that started in {@code [from, to)}: the daily limit. */
    @Query("""
            select count(b) from PopBattle b left join b.opponent o
            where (b.host.id = :userId or o.id = :userId)
              and b.startsAt >= :from and b.startsAt < :to
            """)
    long countStartedBetween(UUID userId, Instant from, Instant to);

    /** The user's battles in these statuses (e.g. one still waiting or running). */
    @Query("""
            select b from PopBattle b left join b.opponent o
            where (b.host.id = :userId or o.id = :userId) and b.status in :statuses
            """)
    List<PopBattle> findByPlayerAndStatusIn(UUID userId, Collection<PopBattleStatus> statuses);
}
