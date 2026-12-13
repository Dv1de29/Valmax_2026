package com.example.backend.map;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import jakarta.persistence.LockModeType;

public interface MapDropRepository extends JpaRepository<MapDrop, UUID> {

    /** Locks the package row, so two players reaching it at once can't both collect it. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from MapDrop d where d.id = :id")
    Optional<MapDrop> findByIdForUpdate(UUID id);

    /** What one player sees: every package still out there, plus the ones they collected (they clear the fog). */
    @Query("""
            select d from MapDrop d left join d.collectedBy c
            where (c is null and (d.expiresAt is null or d.expiresAt > :now)) or c.id = :userId
            order by d.createdAt
            """)
    List<MapDrop> findVisibleTo(UUID userId, Instant now);

    /** Spots that already have a package out there. */
    @Query("""
            select d.spotKey from MapDrop d
            where d.collectedBy is null and (d.expiresAt is null or d.expiresAt > :now)
            """)
    List<String> findActiveSpotKeys(Instant now);

    boolean existsBySpotKeyAndReason(String spotKey, MapDrop.Reason reason);

    /** XP the user earned from packages. */
    @Query("select coalesce(sum(d.rewardXp * d.multiplier), 0) from MapDrop d where d.collectedBy.id = :userId")
    int sumPayoutByCollector(UUID userId);
}
