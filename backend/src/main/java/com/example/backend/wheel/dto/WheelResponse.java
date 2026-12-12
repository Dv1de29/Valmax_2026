package com.example.backend.wheel.dto;

import java.time.Instant;
import java.util.List;

/**
 * The prize wheel: its slices, clockwise from the top, and whether I can spin now.
 *
 * @param canSpin    {@code false} once I've spun today (one spin per festival day)
 * @param nextSpinAt when the next spin unlocks (midnight, festival time), or {@code null} if I can spin now
 */
public record WheelResponse(List<WheelSegmentResponse> segments, boolean canSpin, Instant nextSpinAt) {
}
