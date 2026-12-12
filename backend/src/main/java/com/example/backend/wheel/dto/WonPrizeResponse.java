package com.example.backend.wheel.dto;

import java.time.Instant;
import java.util.UUID;

import com.example.backend.wheel.WheelIcon;
import com.example.backend.wheel.WonPrize;

/** A prize the signed-in user won, with the voucher code to redeem it. */
public record WonPrizeResponse(UUID id, String segmentId, String label, WheelIcon icon, String voucherCode, Instant wonAt) {

    public static WonPrizeResponse of(WonPrize prize) {
        return new WonPrizeResponse(
                prize.getId(),
                prize.getSegmentId(),
                prize.getLabel(),
                prize.getIcon(),
                prize.getVoucherCode(),
                prize.getCreatedAt());
    }
}
