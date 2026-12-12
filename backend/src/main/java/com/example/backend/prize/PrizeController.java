package com.example.backend.prize;

import java.util.UUID;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.security.CurrentUser;
import com.example.backend.common.web.PageResponse;
import com.example.backend.prize.dto.WonPrizeResponse;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

/** My prizes: every voucher I got, from the wheel or the shop. */
@RestController
@RequestMapping("/api/prizes")
public class PrizeController {

    private final PrizeService prizeService;

    public PrizeController(PrizeService prizeService) {
        this.prizeService = prizeService;
    }

    /** {@code GET /api/prizes?page=0&size=20}: my prizes and their voucher codes, newest first. */
    @GetMapping
    public PageResponse<WonPrizeResponse> prizes(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(50) int size) {
        return prizeService.listPrizes(CurrentUser.id(jwt), page, size);
    }

    /** {@code GET /api/prizes/{id}}: one of my prizes (the voucher screen polls it to see when it's used). */
    @GetMapping("/{id}")
    public WonPrizeResponse prize(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return prizeService.getPrize(CurrentUser.id(jwt), id);
    }
}
