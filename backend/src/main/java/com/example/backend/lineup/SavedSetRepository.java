package com.example.backend.lineup;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface SavedSetRepository extends JpaRepository<SavedSet, UUID> {

    List<SavedSet> findByUserId(UUID userId);

    Optional<SavedSet> findByUserIdAndArtistId(UUID userId, String artistId);

    long countByUserId(UUID userId);
}
