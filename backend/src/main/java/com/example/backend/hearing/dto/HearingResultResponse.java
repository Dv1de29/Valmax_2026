package com.example.backend.hearing.dto;

import java.time.Instant;

import com.example.backend.hearing.HearingResult;

/** One test I took this cycle: score in dB SNR (lower is better). */
public record HearingResultResponse(double score, boolean headphones, Instant recordedAt) {

    /** {@code null} for {@code null}. */
    public static HearingResultResponse of(HearingResult result) {
        return result == null ? null
                : new HearingResultResponse(result.getScore(), result.isHeadphones(), result.getRecordedAt());
    }
}
