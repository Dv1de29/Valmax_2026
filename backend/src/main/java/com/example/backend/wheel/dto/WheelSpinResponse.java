package com.example.backend.wheel.dto;

import java.time.Instant;

import com.example.backend.prize.dto.WonPrizeResponse;

/**
 * Result of a spin: where the wheel stops ({@code segmentIndex} in {@link WheelResponse#segments()}) and the prize.
 *
 * @param wonPrize   the saved prize with its voucher code, or {@code null} on the "better luck next time" slice
 * @param nextSpinAt when the next spin unlocks (tomorrow at midnight, festival time)
 */
public record WheelSpinResponse(int segmentIndex, WheelSegmentResponse prize, WonPrizeResponse wonPrize, Instant nextSpinAt) {
}
