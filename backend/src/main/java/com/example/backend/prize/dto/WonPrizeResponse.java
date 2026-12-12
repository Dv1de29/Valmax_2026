package com.example.backend.prize.dto;

import java.time.Instant;
import java.util.UUID;

import com.example.backend.prize.PrizeSource;
import com.example.backend.prize.VoucherStatus;
import com.example.backend.prize.PrizeIcon;
import com.example.backend.prize.WonPrize;

/**
 * A voucher in My prizes, won on the wheel or bought in the shop: the code (shown as a QR),
 * where to redeem it and until when.
 *
 * @param segmentId the wheel slice's or shop item's id
 * @param location  where to redeem it; {@code null} for prizes won before locations existed
 * @param wonAt     when it was won or bought
 * @param expiresAt last moment to redeem it; {@code null} means it never expires
 * @param usedAt    when a stand redeemed it, or {@code null}
 */
public record WonPrizeResponse(
        UUID id,
        PrizeSource source,
        String segmentId,
        String label,
        PrizeIcon icon,
        String voucherCode,
        String location,
        Instant wonAt,
        Instant expiresAt,
        Instant usedAt,
        VoucherStatus status) {

    public static WonPrizeResponse of(WonPrize prize, Instant now) {
        return new WonPrizeResponse(
                prize.getId(),
                prize.getSource(),
                prize.getSegmentId(),
                prize.getLabel(),
                prize.getIcon(),
                prize.getVoucherCode(),
                prize.getLocation(),
                prize.getCreatedAt(),
                prize.getExpiresAt(),
                prize.getUsedAt(),
                prize.statusAt(now));
    }
}
