package com.example.backend.wheel;

import java.util.UUID;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.security.CurrentUser;
import com.example.backend.common.web.PageResponse;
import com.example.backend.wheel.dto.WheelResponse;
import com.example.backend.wheel.dto.WheelSpinResponse;
import com.example.backend.wheel.dto.WonPrizeResponse;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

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

    /** {@code GET /api/wheel/prizes?page=0&size=20}: my prizes and their voucher codes, newest first. */
    @GetMapping("/prizes")
    public PageResponse<WonPrizeResponse> prizes(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(50) int size) {
        return wheelService.listPrizes(CurrentUser.id(jwt), page, size);
    }

    /** {@code GET /api/wheel/prizes/{id}}: one of my prizes (the voucher screen polls it to see when it's used). */
    @GetMapping("/prizes/{id}")
    public WonPrizeResponse prize(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return wheelService.getPrize(CurrentUser.id(jwt), id);
    }
}
