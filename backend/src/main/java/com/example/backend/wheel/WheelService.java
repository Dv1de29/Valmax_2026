package com.example.backend.wheel;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import java.util.random.RandomGenerator;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.error.ConflictException;
import com.example.backend.common.error.NotFoundException;
import com.example.backend.common.web.PageResponse;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;
import com.example.backend.wheel.dto.WheelResponse;
import com.example.backend.wheel.dto.WheelSegmentResponse;
import com.example.backend.wheel.dto.WheelSpinResponse;
import com.example.backend.wheel.dto.WonPrizeResponse;

/**
 * The prize wheel. The slices live here for now; move them to a table once organizers need to edit them.
 * The server picks every prize and saves it as a {@link WonPrize} with a voucher code, so the app only
 * animates to the result it gets back. Each user gets one spin per festival day ({@link User#getLastSpinAt()}).
 */
@Service
public class WheelService {

    /** Clockwise from the top. {@code weight} is the relative chance of landing on the slice (they sum to 100). */
    private static final List<Slice> SLICES = List.of(
            new Slice("mystery-gift", "Mystery gift", WheelIcon.GIFT, 2),
            new Slice("free-water", "Free water", WheelIcon.TICKET, 12),
            new Slice("drinks-10", "10% off drinks", WheelIcon.TICKET, 10),
            new Slice("bar-fast-lane", "Bar fast lane, 1 hour", WheelIcon.TICKET, 6),
            new Slice("backstage-tour", "Jackpot: backstage tour", WheelIcon.STAR, 1),
            new Slice("free-soft-drink", "Free soft drink", WheelIcon.TICKET, 10),
            new Slice("merch-15", "15% off merch", WheelIcon.TICKET, 8),
            new Slice("free-snack", "Free snack", WheelIcon.TICKET, 10),
            new Slice("free-locker", "Free locker, 1 day", WheelIcon.TICKET, 6),
            new Slice("no-prize", "Better luck next time", WheelIcon.CLOVER, 20),
            new Slice("food-10", "10% off food", WheelIcon.TICKET, 10),
            new Slice("vip-area", "VIP area, 30 min", WheelIcon.TICKET, 5));

    private static final int TOTAL_WEIGHT = SLICES.stream().mapToInt(Slice::weight).sum();

    /** No 0/O or 1/I, so a code read out loud at a bar can't be mistyped. */
    private static final String CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    /** A "day" for the one-spin rule runs midnight to midnight in the festival's time zone. */
    private static final ZoneId FESTIVAL_ZONE = ZoneId.of("Europe/Bucharest");

    private final RandomGenerator random = new SecureRandom();
    private final Clock clock = Clock.system(FESTIVAL_ZONE);
    private final WonPrizeRepository wonPrizes;
    private final UserRepository users;

    public WheelService(WonPrizeRepository wonPrizes, UserRepository users) {
        this.wonPrizes = wonPrizes;
        this.users = users;
    }

    @Transactional(readOnly = true)
    public WheelResponse getWheel(UUID userId) {
        boolean canSpin = !spunToday(findUser(userId));
        return new WheelResponse(
                SLICES.stream().map(Slice::toResponse).toList(), canSpin, canSpin ? null : startOfTomorrow());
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
        user.recordSpin(clock.instant());

        int index = pickIndex();
        Slice slice = SLICES.get(index);
        WonPrizeResponse wonPrize = slice.isPrize() ? WonPrizeResponse.of(save(user, slice)) : null;
        return new WheelSpinResponse(index, slice.toResponse(), wonPrize, startOfTomorrow());
    }

    /** The user's prizes, newest first. */
    @Transactional(readOnly = true)
    public PageResponse<WonPrizeResponse> listPrizes(UUID userId, int page, int size) {
        return PageResponse.of(
                wonPrizes.findByUserIdOrderByCreatedAtDesc(userId, PageRequest.of(page, size)), WonPrizeResponse::of);
    }

    private User findUser(UUID userId) {
        return users.findById(userId).orElseThrow(() -> new NotFoundException("User", userId));
    }

    private boolean spunToday(User user) {
        Instant last = user.getLastSpinAt();
        return last != null && LocalDate.ofInstant(last, FESTIVAL_ZONE).equals(LocalDate.now(clock));
    }

    private Instant startOfTomorrow() {
        return LocalDate.now(clock).plusDays(1).atStartOfDay(FESTIVAL_ZONE).toInstant();
    }

    private WonPrize save(User user, Slice slice) {
        return wonPrizes.save(new WonPrize(user, slice.id(), slice.label(), slice.icon(), newVoucherCode()));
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

    /** {@code VMX-K7P2-Q9MD}: about 10^12 combinations, so a clash with the unique constraint is practically impossible. */
    private String newVoucherCode() {
        StringBuilder code = new StringBuilder("VMX-");
        for (int i = 0; i < 8; i++) {
            if (i == 4) {
                code.append('-');
            }
            code.append(CODE_ALPHABET.charAt(random.nextInt(CODE_ALPHABET.length())));
        }
        return code.toString();
    }

    private record Slice(String id, String label, WheelIcon icon, int weight) {

        /** The clover slice is "better luck next time": nothing to save. */
        boolean isPrize() {
            return icon != WheelIcon.CLOVER;
        }

        WheelSegmentResponse toResponse() {
            return new WheelSegmentResponse(id, label, icon);
        }
    }
}
