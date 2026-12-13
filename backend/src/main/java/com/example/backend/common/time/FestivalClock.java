package com.example.backend.common.time;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.OptionalInt;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * Time as the festival sees it: a "day" runs midnight to midnight in {@code Europe/Bucharest}, and
 * the festival's own days are numbered from {@code app.festival.first-day} ({@link FestivalProperties}).
 * Used for the once-a-day wheel spin, voucher expiry, "Day 2" on Home and the line-up dates.
 */
@Component
@EnableConfigurationProperties(FestivalProperties.class)
public class FestivalClock {

    public static final ZoneId ZONE = ZoneId.of("Europe/Bucharest");

    private final Clock clock;
    private final FestivalProperties festival;

    /** {@code clock} is the system clock ({@link TimeConfig}); tests swap in one they can move. */
    public FestivalClock(FestivalProperties festival, Clock clock) {
        this.festival = festival;
        this.clock = clock.withZone(ZONE);
    }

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

    /** Today's festival day, 1 to {@link #festivalDays()}; empty before or after the festival. */
    public OptionalInt festivalDay() {
        long day = ChronoUnit.DAYS.between(festival.firstDay(), today()) + 1;
        return day >= 1 && day <= festival.days() ? OptionalInt.of((int) day) : OptionalInt.empty();
    }

    public int festivalDays() {
        return festival.days();
    }

    /** The moment festival day {@code day} (1-based) reaches {@code time}; a time before 06:00 counts as that night. */
    public Instant atFestivalDay(int day, LocalTime time) {
        LocalDate date = festival.firstDay().plusDays(day - 1L);
        if (time.isBefore(LocalTime.of(6, 0))) {
            date = date.plusDays(1);
        }
        return date.atTime(time).atZone(ZONE).toInstant();
    }
}
