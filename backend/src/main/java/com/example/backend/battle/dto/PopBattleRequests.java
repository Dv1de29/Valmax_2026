package com.example.backend.battle.dto;

import java.util.UUID;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Request bodies of {@code /api/battles/pop}. */
public final class PopBattleRequests {

    private PopBattleRequests() {
    }

    /** {@code POST /api/battles/pop}: host a battle of this variant. */
    public record Host(@NotNull(message = "Pick a battle.") UUID taskId) {
    }

    /** {@code POST /api/battles/pop/join}: the code from the host's QR. */
    public record Join(
            @NotBlank(message = "Scan the battle's QR code.") @Size(max = 64, message = "That isn't a battle code.") String code) {
    }

    /** {@code POST /api/battles/pop/{id}/taps}: my running total (not the taps since the last report). */
    public record Taps(@Min(0) @Max(100_000) int count) {
    }
}
