package com.example.backend.shop;

import com.example.backend.common.persistence.BaseEntity;
import com.example.backend.user.User;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/**
 * A shop item a user bought, with the voucher code they show (as a QR) at the stand.
 * Each item can be bought once per user (unique constraint). {@code createdAt} is when it was bought.
 */
@Entity
@Table(
        name = "purchases",
        uniqueConstraints = {
            // user_id lookups use this constraint's index.
            @UniqueConstraint(name = "uk_purchases_user_item", columnNames = {"user_id", "item_id"}),
            @UniqueConstraint(name = "uk_purchases_voucher_code", columnNames = "voucher_code")
        })
public class Purchase extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    /** The shop item's id, e.g. {@code official-tshirt}. */
    @Column(nullable = false, length = 40)
    private String itemId;

    /** What it cost when bought. */
    @Column(nullable = false)
    private int price;

    @Column(nullable = false, length = 20)
    private String voucherCode;

    protected Purchase() {
        // for JPA
    }

    public Purchase(User user, String itemId, int price, String voucherCode) {
        this.user = user;
        this.itemId = itemId;
        this.price = price;
        this.voucherCode = voucherCode;
    }

    public User getUser() {
        return user;
    }

    public String getItemId() {
        return itemId;
    }

    public int getPrice() {
        return price;
    }

    public String getVoucherCode() {
        return voucherCode;
    }
}
