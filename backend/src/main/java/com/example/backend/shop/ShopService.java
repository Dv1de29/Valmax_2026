package com.example.backend.shop;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.error.ConflictException;
import com.example.backend.common.error.NotFoundException;
import com.example.backend.shop.dto.PurchaseResponse;
import com.example.backend.shop.dto.ShopItemResponse;
import com.example.backend.shop.dto.ShopResponse;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;
import com.example.backend.prize.PrizeSource;
import com.example.backend.prize.PrizeService;
import com.example.backend.prize.WonPrize;

/**
 * The coin shop. The catalog is {@link ShopItem}s ({@code shop_items}, seeded by {@code CatalogSeeder}).
 * Each item can be bought once per user; buying takes its price from {@link User#getCoins()}, adds a
 * voucher to the user's prizes ({@link PrizeService#issueVoucher}) and saves a {@link Purchase} with
 * the same code.
 */
@Service
public class ShopService {

    /** A bought item's voucher lasts until midnight this many days from the purchase (the rest of the festival). */
    private static final int VOUCHER_DAYS = 3;

    private final ShopItemRepository catalog;
    private final PurchaseRepository purchases;
    private final UserRepository users;
    private final PrizeService prizeService;

    public ShopService(ShopItemRepository catalog, PurchaseRepository purchases, UserRepository users, PrizeService prizeService) {
        this.catalog = catalog;
        this.purchases = purchases;
        this.users = users;
        this.prizeService = prizeService;
    }

    @Transactional(readOnly = true)
    public ShopResponse getShop(UUID userId) {
        User user = findUser(userId);
        Map<String, Purchase> mine = purchases.findByUserId(userId).stream()
                .collect(Collectors.toMap(Purchase::getItemId, Function.identity()));
        List<ShopItemResponse> items = catalog.findAllByOrderByPositionAsc().stream()
                .map(item -> toResponse(item, Optional.ofNullable(mine.get(item.getCode()))))
                .toList();
        return new ShopResponse(user.getCoins(), items);
    }

    /**
     * Buys an item. Errors: 404 unknown item, 409 {@code already_purchased} or {@code insufficient_coins}.
     * Two buys at once can't both pass: the second fails on the user's version or the unique
     * (user, item) constraint, as 409 {@code conflict}.
     */
    @Transactional
    public PurchaseResponse purchase(UUID userId, String itemId) {
        ShopItem item = catalog.findByCode(itemId).orElseThrow(() -> new NotFoundException("Item", itemId));
        User user = findUser(userId);
        if (purchases.existsByUserIdAndItemId(userId, itemId)) {
            throw new ConflictException("already_purchased", "You already bought this.");
        }
        if (user.getCoins() < item.getPrice()) {
            throw new ConflictException("insufficient_coins",
                    "Not enough coins: you need " + (item.getPrice() - user.getCoins()) + " more.");
        }
        user.spendCoins(item.getPrice());
        // The voucher also lands in My prizes, where it can be shown as a QR and redeemed by a stand.
        WonPrize voucher = prizeService.issueVoucher(
                PrizeSource.SHOP, user, item.getCode(), item.getName(), item.voucherIcon(), item.getLocation(), VOUCHER_DAYS);
        Purchase purchase = purchases.save(new Purchase(user, item.getCode(), item.getPrice(), voucher.getVoucherCode()));
        return new PurchaseResponse(user.getCoins(), toResponse(item, Optional.of(purchase)));
    }

    private User findUser(UUID userId) {
        return users.findById(userId).orElseThrow(() -> new NotFoundException("User", userId));
    }

    private static ShopItemResponse toResponse(ShopItem item, Optional<Purchase> purchase) {
        return new ShopItemResponse(item.getCode(), item.getName(), item.getCategory(), item.getLocation(), item.getPrice(),
                item.getIcon(), item.isFeatured(), purchase.isPresent(), purchase.map(Purchase::getVoucherCode).orElse(null));
    }
}
