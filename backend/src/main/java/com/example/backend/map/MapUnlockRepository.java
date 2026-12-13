package com.example.backend.map;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface MapUnlockRepository extends JpaRepository<MapUnlock, UUID> {

    boolean existsByUserIdAndLocationId(UUID userId, UUID locationId);

    /** The pin ids of every place the user has unlocked. */
    @Query("select u.location.pinId from MapUnlock u where u.user.id = :userId")
    List<String> findPinIdsByUserId(UUID userId);

    /** All the pin XP the user has earned on the map. */
    @Query("select coalesce(sum(u.xpAwarded), 0) from MapUnlock u where u.user.id = :userId")
    int sumXpByUserId(UUID userId);

    @Modifying
    @Query("delete from MapUnlock u where u.user.id = :userId")
    void deleteByUserId(UUID userId);
}
