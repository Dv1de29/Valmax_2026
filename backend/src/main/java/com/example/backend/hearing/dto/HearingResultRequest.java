package com.example.backend.hearing.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

/**
 * A finished hearing test.
 *
 * @param score      the speech reception threshold in dB SNR (lower is better), -30 to 20
 * @param headphones whether the player wore headphones (scores with and without aren't comparable)
 */
public record HearingResultRequest(
        @NotNull @DecimalMin("-30") @DecimalMax("20") Double score,
        boolean headphones) {
}
