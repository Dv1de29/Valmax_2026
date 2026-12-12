package com.example.backend.prize;

import java.time.Instant;
import java.util.Locale;
import java.util.UUID;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.error.ConflictException;
import com.example.backend.common.error.NotFoundException;
import com.example.backend.common.time.FestivalClock;
import com.example.backend.common.voucher.VoucherCodeGenerator;
import com.example.backend.common.web.PageResponse;
import com.example.backend.prize.dto.WonPrizeResponse;
import com.example.backend.user.User;

/**
 * My prizes: the vouchers users get from the wheel, the shop or anything else that hands out prizes
 * ({@link PrizeSource}). Sources call {@link #issueVoucher}; users list and open them; stands redeem
 * them once, before they expire.
 */
@Service
public class PrizeService {

    private final WonPrizeRepository wonPrizes;
    private final VoucherCodeGenerator voucherCodes;
    private final FestivalClock clock;

    public PrizeService(WonPrizeRepository wonPrizes, VoucherCodeGenerator voucherCodes, FestivalClock clock) {
        this.wonPrizes = wonPrizes;
        this.voucherCodes = voucherCodes;
        this.clock = clock;
    }

    /**
     * Adds a voucher to the user's prizes, with a new code, valid until midnight {@code validDays} days from now.
     * Call it inside the caller's transaction (the wheel for a win, the shop for a purchase).
     *
     * @param itemId the wheel slice's or shop item's id, e.g. {@code free-water}
     */
    @Transactional
    public WonPrize issueVoucher(PrizeSource source, User user, String itemId, String label, PrizeIcon icon,
            String location, int validDays) {
        return wonPrizes.save(new WonPrize(
                source, user, itemId, label, icon, voucherCodes.newCode(), location, clock.midnightIn(validDays)));
    }

    /** The user's prizes, newest first. */
    @Transactional(readOnly = true)
    public PageResponse<WonPrizeResponse> listPrizes(UUID userId, int page, int size) {
        Instant now = clock.now();
        return PageResponse.of(
                wonPrizes.findByUserIdOrderByCreatedAtDesc(userId, PageRequest.of(page, size)),
                prize -> WonPrizeResponse.of(prize, now));
    }

    /** One of the user's prizes; 404 if it doesn't exist or belongs to someone else. */
    @Transactional(readOnly = true)
    public WonPrizeResponse getPrize(UUID userId, UUID prizeId) {
        WonPrize prize = wonPrizes.findByIdAndUserId(prizeId, userId)
                .orElseThrow(() -> new NotFoundException("Prize", prizeId));
        return WonPrizeResponse.of(prize, clock.now());
    }

    /**
     * A stand redeems a voucher it scanned. Errors: 404 unknown code, 409 {@code voucher_used} or
     * {@code voucher_expired}. Two scans at once can't both pass (optimistic lock → 409 {@code conflict}).
     */
    @Transactional
    public WonPrizeResponse redeem(String code) {
        WonPrize prize = wonPrizes.findByVoucherCode(code.trim().toUpperCase(Locale.ROOT))
                .orElseThrow(() -> new NotFoundException("No voucher with that code."));
        Instant now = clock.now();
        switch (prize.statusAt(now)) {
            case USED -> throw new ConflictException("voucher_used", "This voucher was already used.");
            case EXPIRED -> throw new ConflictException("voucher_expired", "This voucher has expired.");
            case ACTIVE -> prize.redeem(now);
        }
        return WonPrizeResponse.of(prize, now);
    }
}
