package com.example.backend.leaderboard;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface DailyXpRepository extends JpaRepository<DailyXp, UUID> {

    Optional<DailyXp> findByUserIdAndDay(UUID userId, LocalDate day);

    /** That day's best, most XP first (ties by name), with their users. */
    @Query("""
            select d from DailyXp d join fetch d.user u
            where d.day = :day and d.xp > 0
            order by d.xp desc, u.displayName asc, u.username asc
            """)
    List<DailyXp> findTopForDay(LocalDate day, Pageable page);

    /** How many players earned more than {@code xp} that day: my rank is this + 1. */
    long countByDayAndXpGreaterThan(LocalDate day, int xp);
}
