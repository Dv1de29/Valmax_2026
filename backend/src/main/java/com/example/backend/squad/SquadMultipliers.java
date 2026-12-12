package com.example.backend.squad;

import java.util.List;

/**
 * XP multiplier a squad earns by size: the more members, the higher it is.
 * The app gets the whole table (in {@code SquadResponse.multiplierTiers}) and highlights the tier
 * that applies: the highest one whose {@code minMembers} the squad reaches. Under 2 members: x1.
 *
 * <p>Tune the numbers here; the app picks them up from the response.
 */
public final class SquadMultipliers {

    /** Ascending by {@code minMembers}. */
    public static final List<Tier> TIERS = List.of(
            new Tier(2, 1.3),
            new Tier(3, 1.4),
            new Tier(4, 1.5),
            new Tier(5, 1.6),
            new Tier(6, 1.7));

    private SquadMultipliers() {
    }

    /** The multiplier for a squad of {@code memberCount}; 1.0 below the first tier. */
    public static double forMemberCount(int memberCount) {
        return TIERS.stream()
                .filter(tier -> memberCount >= tier.minMembers())
                .mapToDouble(Tier::multiplier)
                .reduce((first, second) -> second)
                .orElse(1.0);
    }

    /**
     * @param minMembers members needed (leader included)
     * @param multiplier XP multiplier, e.g. 1.5
     */
    public record Tier(int minMembers, double multiplier) {
    }
}
