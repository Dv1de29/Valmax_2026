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
import com.example.backend.prize.PrizeService;
import com.example.backend.prize.PrizeSource;
import com.example.backend.prize.dto.WonPrizeResponse;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;
import com.example.backend.wheel.dto.WheelResponse;
import com.example.backend.wheel.dto.WheelSegmentResponse;
import com.example.backend.wheel.dto.WheelSpinResponse;

/**
 * The prize wheel. Its slices are {@link WheelSegment}s ({@code wheel_segments}, seeded by {@code CatalogSeeder}).
 * The server picks every prize and adds it to My prizes through {@link PrizeService#issueVoucher}, so the
 * app only animates to the result it gets back. Each user gets one spin per festival day
 * ({@link User#getLastSpinAt()}). Listing and redeeming prizes is {@link PrizeService}'s job.
 */
@Service
public class WheelService {

    private final RandomGenerator random = new SecureRandom();
    private final WheelSegmentRepository segments;
    private final PrizeService prizeService;
    private final UserRepository users;
    private final FestivalClock clock;

    public WheelService(WheelSegmentRepository segments, PrizeService prizeService, UserRepository users, FestivalClock clock) {
        this.segments = segments;
        this.prizeService = prizeService;
        this.users = users;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public WheelResponse getWheel(UUID userId) {
        boolean canSpin = !spunToday(findUser(userId));
        return new WheelResponse(
                segments.findAllByOrderByPositionAsc().stream().map(WheelService::toResponse).toList(),
                canSpin, canSpin ? null : clock.midnightIn(1));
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

        List<WheelSegment> wheel = segments.findAllByOrderByPositionAsc();
        int index = pickIndex(wheel);
        WheelSegment slice = wheel.get(index);
        WonPrizeResponse wonPrize = slice.isPrize()
                ? WonPrizeResponse.of(prizeService.issueVoucher(PrizeSource.WHEEL, user, slice.getCode(), slice.getLabel(),
                        slice.getIcon(), slice.getLocation(), slice.getValidDays()), now)
                : null;
        return new WheelSpinResponse(index, toResponse(slice), wonPrize, clock.midnightIn(1));
    }


    private User findUser(UUID userId) {
        return users.findById(userId).orElseThrow(() -> new NotFoundException("User", userId));
    }

    private boolean spunToday(User user) {
        Instant last = user.getLastSpinAt();
        return last != null && clock.isToday(last);
    }

    /** Weighted pick: a slice with weight 10 comes up five times as often as one with weight 2. */
    private int pickIndex(List<WheelSegment> wheel) {
        int total = wheel.stream().mapToInt(WheelSegment::getWeight).sum();
        if (total <= 0) {
            throw new IllegalStateException("The wheel has no slices with a weight");
        }
        int roll = random.nextInt(total);
        for (int i = 0; i < wheel.size(); i++) {
            roll -= wheel.get(i).getWeight();
            if (roll < 0) {
                return i;
            }
        }
        throw new IllegalStateException("Wheel weights do not add up");
    }

    private static WheelSegmentResponse toResponse(WheelSegment slice) {
        return new WheelSegmentResponse(slice.getCode(), slice.getLabel(), slice.getIcon());
    }
}
