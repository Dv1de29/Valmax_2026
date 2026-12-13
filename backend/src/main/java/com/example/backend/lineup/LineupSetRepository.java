package com.example.backend.lineup;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface LineupSetRepository extends JpaRepository<LineupSet, UUID> {

    Optional<LineupSet> findByCode(String code);
}
