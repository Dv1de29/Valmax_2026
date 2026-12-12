package com.example.backend.shop;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.security.CurrentUser;
import com.example.backend.shop.dto.PurchaseResponse;
import com.example.backend.shop.dto.ShopResponse;

@RestController
@RequestMapping("/api/shop")
public class ShopController {

    private final ShopService shopService;

    public ShopController(ShopService shopService) {
        this.shopService = shopService;
    }

    /** {@code GET /api/shop}: my coins and every item, with what I already bought. */
    @GetMapping
    public ShopResponse shop(@AuthenticationPrincipal Jwt jwt) {
        return shopService.getShop(CurrentUser.id(jwt));
    }

    /** {@code POST /api/shop/items/{id}/purchase}: 409 {@code insufficient_coins} / {@code already_purchased}. */
    @PostMapping("/items/{id}/purchase")
    public PurchaseResponse purchase(@AuthenticationPrincipal Jwt jwt, @PathVariable String id) {
        return shopService.purchase(CurrentUser.id(jwt), id);
    }
}
