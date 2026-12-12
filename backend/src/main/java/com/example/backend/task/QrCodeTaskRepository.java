package com.example.backend.task;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface QrCodeTaskRepository extends JpaRepository<QrCodeTask, UUID> {

    Optional<QrCodeTask> findByQrToken(String qrToken);

    /** Every QR task, for the dev-only codes list. */
    List<QrCodeTask> findAllByOrderByTitleAsc();

    Optional<QrCodeTask> findByTitle(String title);
}
