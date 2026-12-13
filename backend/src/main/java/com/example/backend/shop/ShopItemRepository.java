package com.example.backend.shop;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ShopItemRepository extends JpaRepository<ShopItem, UUID> {

    /** The catalog in shop order (featured first). */
    List<ShopItem> findAllByOrderByPositionAsc();

    Optional<ShopItem> findByCode(String code);
}
