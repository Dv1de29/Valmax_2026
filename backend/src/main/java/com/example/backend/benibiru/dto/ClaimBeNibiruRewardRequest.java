package com.example.backend.benibiru.dto;

import com.example.backend.benibiru.BeNibiruRewardType;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ClaimBeNibiruRewardRequest(
        @NotNull(message = "Choose a BeNibiru reward.") BeNibiruRewardType type,
        @NotBlank(message = "Missing BeNibiru round.") @Size(max = 64, message = "That isn't a BeNibiru round.") String cycleId,
        @NotBlank(message = "Missing BeNibiru capture.") @Size(max = 64, message = "That isn't a BeNibiru capture.") String captureId) {
}
