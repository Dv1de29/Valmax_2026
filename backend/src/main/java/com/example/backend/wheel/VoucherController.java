package com.example.backend.wheel;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.wheel.dto.RedeemVoucherRequest;
import com.example.backend.wheel.dto.WonPrizeResponse;

import jakarta.validation.Valid;

/** For stand staff: redeem the voucher a customer shows. ADMIN only (see {@code SecurityConfig}). */
@RestController
@RequestMapping("/api/vouchers")
public class VoucherController {

    private final WheelService wheelService;

    public VoucherController(WheelService wheelService) {
        this.wheelService = wheelService;
    }

    /** {@code POST /api/vouchers/redeem}: marks the scanned voucher used. 409 {@code voucher_used} / {@code voucher_expired}. */
    @PostMapping("/redeem")
    public WonPrizeResponse redeem(@Valid @RequestBody RedeemVoucherRequest request) {
        return wheelService.redeem(request.code());
    }
}
