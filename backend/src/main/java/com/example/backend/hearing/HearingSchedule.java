package com.example.backend.hearing;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

import com.example.backend.common.time.FestivalClock;

/**
 * When hearing tests can be taken, in festival time ({@code Europe/Bucharest}). A cycle runs from 12:00 to
 * 12:00 the next day and is named by the day it starts:
 * <ul>
 *   <li>"before" test: that day 12:00-18:00;</li>
 *   <li>closed 18:00-06:00 (the shows);</li>
 *   <li>"after" test: the next morning 06:00-12:00, and at least {@link #COOLDOWN} after the "before" one.</li>
 * </ul>
 * At 12:00 a new cycle starts, so a player can do the check once per cycle.
 */
public final class HearingSchedule {

    public static final LocalTime CYCLE_START = LocalTime.NOON;
    public static final LocalTime BEFORE_CLOSES = LocalTime.of(18, 0);
    public static final LocalTime AFTER_OPENS = LocalTime.of(6, 0);
    public static final Duration COOLDOWN = Duration.ofHours(3);

    private HearingSchedule() {
    }

    /** The cycle {@code now} falls in: today from 12:00, else yesterday's. */
    public static LocalDate cycleDay(Instant now) {
        var local = now.atZone(FestivalClock.ZONE);
        return local.toLocalTime().isBefore(CYCLE_START) ? local.toLocalDate().minusDays(1) : local.toLocalDate();
    }

    public static boolean inBeforeWindow(LocalDate day, Instant now) {
        return !now.isBefore(at(day, CYCLE_START)) && now.isBefore(at(day, BEFORE_CLOSES));
    }

    /** The "after" test opens: the morning after {@code day}, 06:00. */
    public static Instant afterOpens(LocalDate day) {
        return at(day.plusDays(1), AFTER_OPENS);
    }

    /** The cycle ends (and the next "before" test opens): the day after {@code day}, 12:00. */
    public static Instant cycleEnds(LocalDate day) {
        return at(day.plusDays(1), CYCLE_START);
    }

    private static Instant at(LocalDate day, LocalTime time) {
        return day.atTime(time).atZone(FestivalClock.ZONE).toInstant();
    }
}
