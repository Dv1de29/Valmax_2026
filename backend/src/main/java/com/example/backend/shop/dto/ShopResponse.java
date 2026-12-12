package com.example.backend.shop.dto;

import java.util.List;

/** {@code GET /api/shop}: my coin balance and every item, the featured offer first. */
public record ShopResponse(int coins, List<ShopItemResponse> items) {
}
