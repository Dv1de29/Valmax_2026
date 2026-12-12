package com.example.backend.shop.dto;

/** {@code POST /api/shop/items/{id}/purchase}: my balance after paying, and the item now marked purchased with its voucher. */
public record PurchaseResponse(int coins, ShopItemResponse item) {
}
