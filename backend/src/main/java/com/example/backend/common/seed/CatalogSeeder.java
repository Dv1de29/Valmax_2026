package com.example.backend.common.seed;

import java.time.LocalTime;
import java.util.List;
import java.util.stream.IntStream;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.lineup.LineupSet;
import com.example.backend.lineup.LineupSetRepository;
import com.example.backend.map.DropSpot;
import com.example.backend.map.DropSpotRepository;
import com.example.backend.prize.PrizeIcon;
import com.example.backend.shop.ShopCategory;
import com.example.backend.shop.ShopIcon;
import com.example.backend.shop.ShopItem;
import com.example.backend.shop.ShopItemRepository;
import com.example.backend.wheel.WheelSegment;
import com.example.backend.wheel.WheelSegmentRepository;

/**
 * Fills the catalogs the app reads: the prize wheel's slices, the shop's items, the festival line-up and the
 * hidden-package spots. Runs in every environment (like {@code MapLocationSync}), before the dev seed, and
 * fills each table only while it's empty, so edits made in the database are never overwritten. Stands, brands
 * and artists are fictional test data.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 20)
public class CatalogSeeder implements ApplicationRunner {

    /**
     * Clockwise from the top. Weight = relative chance (they sum to 100); validDays = the voucher lasts until
     * midnight that many days from the win (1 = until tonight).
     */
    static final List<WheelSlice> WHEEL = List.of(
            new WheelSlice("mystery-gift", "Mystery gift", PrizeIcon.GIFT, 2, "Info Point, Main Gate", 3),
            new WheelSlice("free-water", "Free water", PrizeIcon.TICKET, 12, "Water Station, Main Stage", 1),
            new WheelSlice("drinks-10", "10% off drinks", PrizeIcon.TICKET, 10, "Bar Laguna, Beach Stage", 2),
            new WheelSlice("bar-fast-lane", "Bar fast lane, 1 hour", PrizeIcon.TICKET, 6, "Main Bar, Main Stage", 1),
            new WheelSlice("backstage-tour", "Jackpot: backstage tour", PrizeIcon.STAR, 1, "Info Point, Main Gate", 3),
            new WheelSlice("free-soft-drink", "Free soft drink", PrizeIcon.TICKET, 10, "Fizz Corner, Food Court", 1),
            new WheelSlice("merch-15", "15% off merch", PrizeIcon.TICKET, 8, "Merch Tent, Main Gate", 3),
            new WheelSlice("free-snack", "Free snack", PrizeIcon.TICKET, 10, "Snack Shack, Food Court", 1),
            new WheelSlice("free-locker", "Free locker, 1 day", PrizeIcon.TICKET, 6, "Lockers, Gate A", 1),
            new WheelSlice("no-prize", "Better luck next time", PrizeIcon.CLOVER, 20, null, 0),
            new WheelSlice("food-10", "10% off food", PrizeIcon.TICKET, 10, "Food Court, Stand 3", 2),
            new WheelSlice("vip-area", "VIP area, 30 min", PrizeIcon.TICKET, 5, "VIP Lounge, Main Stage", 1));

    /** Featured offers first (the carousel above the grid), then the grid: discounts and a free soda. */
    static final List<Item> SHOP = List.of(
            new Item("merch-20", "20% off merch", ShopCategory.MERCH, "Merch Tent, Main Gate", 350, ShopIcon.SHIRT, true),
            new Item("drinks-15", "15% off drinks", ShopCategory.DRINKS, "All bars", 250, ShopIcon.DRINK, true),
            new Item("food-20", "20% off food", ShopCategory.FOOD, "Food Court", 250, ShopIcon.FOOD, true),
            new Item("free-soda", "Free soda", ShopCategory.DRINKS, "Fizz Corner, Food Court", 100, ShopIcon.DRINK, false),
            new Item("food-10", "10% off food", ShopCategory.FOOD, "Food Court", 120, ShopIcon.FOOD, false),
            new Item("food-trucks-15", "15% off at the food trucks", ShopCategory.FOOD, "Food trucks, Beach Stage", 180, ShopIcon.FOOD, false),
            new Item("drinks-10", "10% off drinks", ShopCategory.DRINKS, "All bars", 120, ShopIcon.DRINK, false),
            new Item("merch-10", "10% off merch", ShopCategory.MERCH, "Merch Tent, Main Gate", 180, ShopIcon.SHIRT, false));

    /** {@code day} is the festival day (1-based); a start before 06:00 is that night, after midnight. */
    static final List<Performance> LINEUP = List.of(
            new Performance("night-service", "Night Service", "House / Disco", "Ocean Drive", 1, LocalTime.of(23, 0), 90),
            new Performance("neon-tides", "Neon Tides", "Synthwave", "Mainstage", 2, LocalTime.of(22, 0), 75),
            new Performance("kira-vale", "Kira Vale", "Afro House", "Beachfront", 2, LocalTime.of(0, 30), 90),
            new Performance("lowtide-club", "Lowtide Club", "Deep House", "Ocean Drive", 3, LocalTime.of(21, 30), 60),
            new Performance("static-bloom", "Static Bloom", "Techno", "Mainstage", 3, LocalTime.of(23, 45), 120));

    /** Anchor pin + offset (% of the map), fallback position; the first, third and fourth get a package at the start. */
    static final List<Spot> DROP_SPOTS = List.of(
            new Spot("planet-park", "PLANET PARK", "G", -7.2, 6.8, 33.5, 58.5, true),
            new Spot("zone-c", "ZONE C // BERĂRIA", "C", 1.6, -3.6, 16.8, 37.5, false),
            new Spot("funfair", "FUNFAIR // ZONE F", "F", 3.6, -1.2, 22.7, 27.3, true),
            new Spot("east-strip", "LIDL // EAST STRIP", "food_E", 1.6, 4.2, 69.3, 28.1, true),
            new Spot("big-top", "BIG TOP", "big_top", 3.2, -2.4, 35.4, 68.6, false),
            new Spot("lidl", "MAGAZIN LIDL", "P_E", -2.4, 3.4, 65.0, 14.1, false));

    record WheelSlice(String code, String label, PrizeIcon icon, int weight, String location, int validDays) {
    }

    record Performance(String code, String name, String genre, String stage, int day, LocalTime start, int minutes) {
    }

    record Item(String code, String name, ShopCategory category, String location, int price, ShopIcon icon, boolean featured) {
    }

    record Spot(String key, String areaName, String anchorPinId, double dx, double dy, double fallbackX, double fallbackY,
            boolean seed) {
    }

    private static final Logger log = LoggerFactory.getLogger(CatalogSeeder.class);

    private final WheelSegmentRepository wheel;
    private final ShopItemRepository shop;
    private final LineupSetRepository lineup;
    private final DropSpotRepository dropSpots;

    CatalogSeeder(WheelSegmentRepository wheel, ShopItemRepository shop, LineupSetRepository lineup,
            DropSpotRepository dropSpots) {
        this.wheel = wheel;
        this.shop = shop;
        this.lineup = lineup;
        this.dropSpots = dropSpots;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        fillIfEmpty("wheel_segments", wheel, IntStream.range(0, WHEEL.size()).mapToObj(i -> {
            WheelSlice s = WHEEL.get(i);
            return new WheelSegment(s.code(), s.label(), s.icon(), s.weight(), s.location(), s.validDays(), i);
        }).toList());
        fillIfEmpty("shop_items", shop, IntStream.range(0, SHOP.size()).mapToObj(i -> {
            Item s = SHOP.get(i);
            return new ShopItem(s.code(), s.name(), s.category(), s.location(), s.price(), s.icon(), s.featured(), i);
        }).toList());
        fillIfEmpty("lineup_sets", lineup, LINEUP.stream()
                .map(s -> new LineupSet(s.code(), s.name(), s.genre(), s.stage(), s.day(), s.start(), s.minutes()))
                .toList());
        fillIfEmpty("drop_spots", dropSpots, IntStream.range(0, DROP_SPOTS.size()).mapToObj(i -> {
            Spot s = DROP_SPOTS.get(i);
            return new DropSpot(s.key(), s.areaName(), s.anchorPinId(), s.dx(), s.dy(), s.fallbackX(), s.fallbackY(), s.seed(), i);
        }).toList());
    }

    private <T> void fillIfEmpty(String table, JpaRepository<T, ?> repository, List<T> rows) {
        if (repository.count() == 0) {
            repository.saveAll(rows);
            log.info("Catalog: filled {} with {} rows", table, rows.size());
        }
    }
}
