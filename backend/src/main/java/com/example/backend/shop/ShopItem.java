package com.example.backend.shop;

import com.example.backend.common.persistence.BaseEntity;
import com.example.backend.prize.PrizeIcon;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.Min;

/**
 * An item of the coin shop ({@code shop_items}), seeded by {@code common/seed/CatalogSeeder}. {@code code} is
 * the id the app uses (and its photos, `shop-photos.ts`) and {@link Purchase#getItemId()} stores.
 */
@Entity
@Table(name = "shop_items", uniqueConstraints = @UniqueConstraint(name = "uk_shop_items_code", columnNames = "code"))
public class ShopItem extends BaseEntity {

    @Column(nullable = false, length = 40)
    private String code;

    @Column(nullable = false, length = 80)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private ShopCategory category;

    /** The stand that honours the voucher. */
    @Column(nullable = false, length = 120)
    private String location;

    @Min(0)
    @Column(nullable = false)
    private int price;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 15)
    private ShopIcon icon;

    /** In the featured carousel above the grid. */
    @Column(nullable = false)
    private boolean featured;

    /** Order in the shop (featured ones first). */
    @Column(nullable = false)
    private int position;

    protected ShopItem() {
        // for JPA
    }

    public ShopItem(String code, String name, ShopCategory category, String location, int price, ShopIcon icon,
            boolean featured, int position) {
        this.code = code;
        this.name = name;
        this.category = category;
        this.location = location;
        this.price = price;
        this.icon = icon;
        this.featured = featured;
        this.position = position;
    }

    /** How it looks in My prizes: merch as a gift, the rest as a ticket. */
    public PrizeIcon voucherIcon() {
        return category == ShopCategory.MERCH ? PrizeIcon.GIFT : PrizeIcon.TICKET;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public ShopCategory getCategory() {
        return category;
    }

    public String getLocation() {
        return location;
    }

    public int getPrice() {
        return price;
    }

    public ShopIcon getIcon() {
        return icon;
    }

    public boolean isFeatured() {
        return featured;
    }

    public int getPosition() {
        return position;
    }
}
