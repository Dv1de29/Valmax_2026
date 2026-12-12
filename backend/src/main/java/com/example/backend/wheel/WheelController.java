package com.example.backend.wheel;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.security.CurrentUser;
import com.example.backend.wheel.dto.WheelResponse;
import com.example.backend.wheel.dto.WheelSpinResponse;

/** The daily prize wheel. The prizes it gives are listed by {@code PrizeController} ({@code /api/prizes}). */
@RestController
@RequestMapping("/api/wheel")
public class WheelController {

    private final WheelService wheelService;

    public WheelController(WheelService wheelService) {
        this.wheelService = wheelService;
    }

    /** {@code GET /api/wheel}: the slices to draw, clockwise from the top, and whether I can spin today. */
    @GetMapping
    public WheelResponse wheel(@AuthenticationPrincipal Jwt jwt) {
        return wheelService.getWheel(CurrentUser.id(jwt));
    }

    /**
     * {@code POST /api/wheel/spin}: the server picks where the wheel stops and saves the prize.
     * Once per day: a second spin gets 409 {@code already_spun_today}.
     */
    @PostMapping("/spin")
    public WheelSpinResponse spin(@AuthenticationPrincipal Jwt jwt) {
        return wheelService.spin(CurrentUser.id(jwt));
    }
}
