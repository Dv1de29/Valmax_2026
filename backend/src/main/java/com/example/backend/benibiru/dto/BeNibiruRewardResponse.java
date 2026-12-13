package com.example.backend.benibiru.dto;

import com.example.backend.benibiru.BeNibiruRewardType;

public record BeNibiruRewardResponse(BeNibiruRewardType type, int coinsAwarded, int xpAwarded, int coins, int totalXp, int level) {
}
