package com.example.backend.benibiru;

public enum BeNibiruRewardType {
    CAPTURE(50, 100),
    SHARE(100, 150);

    private final int coins;
    private final int xp;

    BeNibiruRewardType(int coins, int xp) {
        this.coins = coins;
        this.xp = xp;
    }

    public int getCoins() {
        return coins;
    }

    public int getXp() {
        return xp;
    }
}
