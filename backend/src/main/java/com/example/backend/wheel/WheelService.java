package com.example.backend.wheel;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.random.RandomGenerator;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.error.ConflictException;
import com.example.backend.common.error.NotFoundException;
import com.example.backend.common.time.FestivalClock;
import com.example.backend.prize.PrizeIcon;
import com.example.backend.prize.PrizeService;
import com.example.backend.prize.PrizeSource;
import com.example.backend.prize.dto.WonPrizeResponse;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;
import com.example.backend.wheel.dto.WheelResponse;
import com.example.backend.wheel.dto.WheelSegmentResponse;
import com.example.backend.wheel.dto.WheelSpinResponse;

/**
 * The prize wheel. The slices live here for now; move them to a table once organizers need to edit them.
 * The server picks every prize and adds it to My prizes through {@link PrizeService#issueVoucher}, so the
 * app only animates to the result it gets back. Each user gets one spin per festival day
 * ({@link User#getLastSpinAt()}). Listing and redeeming prizes is {@link PrizeService}'s job.
 */
@Service
public class WheelService {

    /**
     * Clockwise from the top. {@code weight} is the relative chance of landing on the slice (they sum to 100).
     * {@code validDays} is how long the voucher lasts: until midnight, {@code validDays} days from the win
     * (1 = until tonight). All stands are fictional test data.
     */
    private static final List<Slice> SLICES = List.of(
            new Slice("mystery-gift", "Mystery gift", PrizeIcon.GIFT, 2, "Info Point, Main Gate", 3),
            new Slice("free-water", "Free water", PrizeIcon.TICKET, 12, "Water Station, Main Stage", 1),
            new Slice("drinks-10", "10% off drinks", PrizeIcon.TICKET, 10, "Bar Laguna, Beach Stage", 2),
            new Slice("bar-fast-lane", "Bar fast lane, 1 hour", PrizeIcon.TICKET, 6, "Main Bar, Main Stage", 1),
            new Slice("backstage-tour", "Jackpot: backstage tour", PrizeIcon.STAR, 1, "Info Point, Main Gate", 3),
            new Slice("free-soft-drink", "Free soft drink", PrizeIcon.TICKET, 10, "Fizz Corner, Food Court", 1),
            new Slice("merch-15", "15% off merch", PrizeIcon.TICKET, 8, "Merch Tent, Main Gate", 3),
            new Slice("free-snack", "Free snack", PrizeIcon.TICKET, 10, "Snack Shack, Food Court", 1),
            new Slice("free-locker", "Free locker, 1 day", PrizeIcon.TICKET, 6, "Lockers, Gate A", 1),
            new Slice("no-prize", "Better luck next time", PrizeIcon.CLOVER, 20, null, 0),
            new Slice("food-10", "10% off food", PrizeIcon.TICKET, 10, "Food Court, Stand 3", 2),
            new Slice("vip-area", "VIP area, 30 min", PrizeIcon.TICKET, 5, "VIP Lounge, Main Stage", 1));

    private static final int TOTAL_WEIGHT = SLICES.stream().mapToInt(Slice::weight).sum();

    private final RandomGenerator random = new SecureRandom();
    private final PrizeService prizeService;
    private final UserRepository users;
    private final FestivalClock clock;

    public WheelService(PrizeService prizeService, UserRepository users, FestivalClock clock) {
        this.prizeService = prizeService;
        this.users = users;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public WheelResponse getWheel(UUID userId) {
        boolean canSpin = !spunToday(findUser(userId));
        return new WheelResponse(
                SLICES.stream().map(Slice::toResponse).toList(), canSpin, canSpin ? null : clock.midnightIn(1));
    }


    /**
     * Spins for the user and saves the prize. Two spins at once can't both pass: the second save fails
     * on the user's version and becomes a 409 {@code conflict}.
     */
    @Transactional
    public WheelSpinResponse spin(UUID userId) {
        User user = findUser(userId);
        if (spunToday(user)) {
            throw new ConflictException("already_spun_today", "You've already spun the wheel today. Come back tomorrow!");
        }
        Instant now = clock.now();
        user.recordSpin(now);

        int index = pickIndex();
        Slice slice = SLICES.get(index);
        WonPrizeResponse wonPrize = slice.isPrize()
                ? WonPrizeResponse.of(prizeService.issueVoucher(PrizeSource.WHEEL, user, slice.id(), slice.label(), slice.icon(),
                        slice.location(), slice.validDays()), now)
                : null;
        return new WheelSpinResponse(index, slice.toResponse(), wonPrize, clock.midnightIn(1));
    }


    private User findUser(UUID userId) {
        return users.findById(userId).orElseThrow(() -> new NotFoundException("User", userId));
    }

    private boolean spunToday(User user) {
        Instant last = user.getLastSpinAt();
        return last != null && clock.isToday(last);
    }

    /** Weighted pick: a slice with weight 10 comes up five times as often as one with weight 2. */
    private int pickIndex() {
        int roll = random.nextInt(TOTAL_WEIGHT);
        for (int i = 0; i < SLICES.size(); i++) {
            roll -= SLICES.get(i).weight();
            if (roll < 0) {
                return i;
            }
        }
        throw new IllegalStateException("Wheel weights do not add up");
    }

    private record Slice(String id, String label, PrizeIcon icon, int weight, String location, int validDays) {

        /** The clover slice is "better luck next time": nothing to save. */
        boolean isPrize() {
            return icon != PrizeIcon.CLOVER;
        }

        WheelSegmentResponse toResponse() {
            return new WheelSegmentResponse(id, label, icon);
        }
    }
}
