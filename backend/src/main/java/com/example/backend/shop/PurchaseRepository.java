package com.example.backend.shop;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PurchaseRepository extends JpaRepository<Purchase, UUID> {

    List<Purchase> findByUserId(UUID userId);

    boolean existsByUserIdAndItemId(UUID userId, String itemId);
}
