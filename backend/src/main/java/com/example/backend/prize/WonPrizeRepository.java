package com.example.backend.prize;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WonPrizeRepository extends JpaRepository<WonPrize, UUID> {

    /** A user's prizes, newest first. */
    Page<WonPrize> findByUserIdOrderByCreatedAtDesc(UUID userId, Pageable page);

    /** One prize, only if it belongs to that user. */
    Optional<WonPrize> findByIdAndUserId(UUID id, UUID userId);

    Optional<WonPrize> findByVoucherCode(String voucherCode);

    /** Total prizes ever won or bought by a user (active, used, and expired). */
    long countByUserId(UUID userId);
}
