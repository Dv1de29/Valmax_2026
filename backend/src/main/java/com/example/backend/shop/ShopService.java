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
import com.example.backend.prize.PrizeIcon;
import com.example.backend.prize.PrizeService;
import com.example.backend.prize.WonPrize;

/**
 * The coin shop. The catalog lives here for now; move it to a table once organizers need to edit it.
 * Each item can be bought once per user; buying takes its price from {@link User#getCoins()}, adds a
 * voucher to the user's prizes ({@link PrizeService#issueVoucher}) and saves a {@link Purchase} with
 * the same code.
 */
@Service
public class ShopService {

    /** Featured offers first (the carousel above the grid), then the grid. All stands are fictional test data. */
    private static final List<Item> CATALOG = List.of(
            new Item("official-tshirt", "Official Nibiru T‑Shirt", ShopCategory.MERCH, "Merch Tent, Main Gate", 900, ShopIcon.SHIRT, true),
            new Item("sponsor-2for1", "2 drinks for the price of 1", ShopCategory.DRINKS, "Bar Laguna, Beach Stage", 250, ShopIcon.DRINK, true),
            new Item("merch-priority", "Priority queue at merch", ShopCategory.PERKS, "Merch Tent, Main Gate", 400, ShopIcon.QUEUE, true),
            new Item("food-truck-20", "20% off at the food truck", ShopCategory.FOOD, "Food Court", 200, ShopIcon.FOOD, false),
            new Item("bar-fast-lane", "Bar fast lane, 1 hour", ShopCategory.DRINKS, "All bars", 400, ShopIcon.FAST_LANE, false),
            new Item("neon-frame", "Neon photo frame", ShopCategory.PERKS, "In the app area", 120, ShopIcon.FRAME, false),
            new Item("free-soft-drink", "Free soft drink", ShopCategory.DRINKS, "Food Court", 100, ShopIcon.DRINK, false));

    private static final Map<String, Item> BY_ID = CATALOG.stream().collect(Collectors.toMap(Item::id, Function.identity()));

    /** A bought item's voucher lasts until midnight this many days from the purchase (the rest of the festival). */
    private static final int VOUCHER_DAYS = 3;

    private final PurchaseRepository purchases;
    private final UserRepository users;
    private final PrizeService prizeService;

    public ShopService(PurchaseRepository purchases, UserRepository users, PrizeService prizeService) {
        this.purchases = purchases;
        this.users = users;
        this.prizeService = prizeService;
    }

    @Transactional(readOnly = true)
    public ShopResponse getShop(UUID userId) {
        User user = findUser(userId);
        Map<String, Purchase> mine = purchases.findByUserId(userId).stream()
                .collect(Collectors.toMap(Purchase::getItemId, Function.identity()));
        List<ShopItemResponse> items = CATALOG.stream()
                .map(item -> item.toResponse(Optional.ofNullable(mine.get(item.id()))))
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
        Item item = Optional.ofNullable(BY_ID.get(itemId)).orElseThrow(() -> new NotFoundException("Item", itemId));
        User user = findUser(userId);
        if (purchases.existsByUserIdAndItemId(userId, itemId)) {
            throw new ConflictException("already_purchased", "You already bought this.");
        }
        if (user.getCoins() < item.price()) {
            throw new ConflictException("insufficient_coins",
                    "Not enough coins: you need " + (item.price() - user.getCoins()) + " more.");
        }
        user.spendCoins(item.price());
        // The voucher also lands in My prizes, where it can be shown as a QR and redeemed by a stand.
        WonPrize voucher = prizeService.issueVoucher(
                PrizeSource.SHOP, user, item.id(), item.name(), item.voucherIcon(), item.location(), VOUCHER_DAYS);
        Purchase purchase = purchases.save(new Purchase(user, item.id(), item.price(), voucher.getVoucherCode()));
        return new PurchaseResponse(user.getCoins(), item.toResponse(Optional.of(purchase)));
    }

    private User findUser(UUID userId) {
        return users.findById(userId).orElseThrow(() -> new NotFoundException("User", userId));
    }

    private record Item(String id, String name, ShopCategory category, String location, int price, ShopIcon icon, boolean featured) {

        /** How it looks in My prizes: merch as a gift, the rest as a ticket. */
        PrizeIcon voucherIcon() {
            return category == ShopCategory.MERCH ? PrizeIcon.GIFT : PrizeIcon.TICKET;
        }

        ShopItemResponse toResponse(Optional<Purchase> purchase) {
            return new ShopItemResponse(id, name, category, location, price, icon, featured,
                    purchase.isPresent(), purchase.map(Purchase::getVoucherCode).orElse(null));
        }
    }
}
