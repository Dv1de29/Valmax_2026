package com.example.backend.user;

/**
 * How XP turns into a level and a wristband. Every level takes {@link #XP_PER_LEVEL} XP, starting at
 * level 1 with 0 XP. Tune the numbers here; the app gets the results in {@code PlayerProgressResponse}.
 */
public final class PlayerLevels {

    public static final int XP_PER_LEVEL = 500;
    /** Lowest level for each wristband above Rookie. */
    public static final int MAINSTAGE_FROM_LEVEL = 5;
    public static final int LEGEND_FROM_LEVEL = 15;

    private PlayerLevels() {
    }

    public static int levelFor(int xp) {
        return xp / XP_PER_LEVEL + 1;
    }

    /** XP at which {@code level} starts. */
    public static int levelStartXp(int level) {
        return (level - 1) * XP_PER_LEVEL;
    }

    public static Wristband wristbandFor(int level) {
        if (level >= LEGEND_FROM_LEVEL) {
            return Wristband.LEGEND;
        }
        return level >= MAINSTAGE_FROM_LEVEL ? Wristband.MAINSTAGE : Wristband.ROOKIE;
    }
}
