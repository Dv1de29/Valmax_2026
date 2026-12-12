package com.example.backend.shop.dto;

import com.example.backend.shop.ShopCategory;
import com.example.backend.shop.ShopIcon;

/**
 * An item in the shop, seen by the signed-in user.
 *
 * @param featured    the sponsor offer shown in the big card above the grid
 * @param purchased   whether I already bought it (each item once)
 * @param voucherCode my voucher for it once bought, shown as a QR at {@code location}; otherwise {@code null}
 */
public record ShopItemResponse(
        String id,
        String name,
        ShopCategory category,
        String location,
        int price,
        ShopIcon icon,
        boolean featured,
        boolean purchased,
        String voucherCode) {
}
