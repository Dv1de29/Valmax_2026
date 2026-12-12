package com.example.backend.common.time;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

import org.springframework.stereotype.Component;

/**
 * Time as the festival sees it: a "day" runs midnight to midnight in {@code Europe/Bucharest}.
 * Used for the once-a-day wheel spin and for when vouchers expire.
 */
@Component
public class FestivalClock {

    public static final ZoneId ZONE = ZoneId.of("Europe/Bucharest");

    private final Clock clock = Clock.system(ZONE);

    public Instant now() {
        return clock.instant();
    }

    public LocalDate today() {
        return LocalDate.now(clock);
    }

    /** Whether {@code instant} falls on today's festival day. */
    public boolean isToday(Instant instant) {
        return LocalDate.ofInstant(instant, ZONE).equals(today());
    }

    /** Midnight {@code days} days from today: 1 = tonight. */
    public Instant midnightIn(int days) {
        return today().plusDays(days).atStartOfDay(ZONE).toInstant();
    }
}
