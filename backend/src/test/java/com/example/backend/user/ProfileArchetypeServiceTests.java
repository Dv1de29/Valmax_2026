package com.example.backend.user;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class ProfileArchetypeServiceTests {

    @Test
    void newAccountWithWelcomeCoinsStaysRookie() {
        ProfileArchetype result = ProfileArchetypeService.resolve(
                ProfileArchetype.ROOKIE, 1, 0, Wristband.ROOKIE,
                User.STARTING_COINS, 0, User.MAX_HYPE, 0.0, 0, 0, 0);
        assertThat(result).isEqualTo(ProfileArchetype.ROOKIE);
    }

    @Test
    void legendWristbandOrHighLevelWinsTopGate() {
        ProfileArchetype byWristband = ProfileArchetypeService.resolve(
                ProfileArchetype.NIGHT_SCOUT, 5, 1000, Wristband.LEGEND,
                1000, 5, 5, 90.0, 5, 5, 5);
        ProfileArchetype byLevel = ProfileArchetypeService.resolve(
                ProfileArchetype.PARTY_SOUL, 10, 5000, Wristband.MAINSTAGE,
                1000, 1, 5, 10.0, 0, 0, 0);
        assertThat(byWristband).isEqualTo(ProfileArchetype.MAINSTAGE_LEGEND);
        assertThat(byLevel).isEqualTo(ProfileArchetype.MAINSTAGE_LEGEND);
    }

    @Test
    void soloSquadDoesNotGrantSquadCaptain() {
        ProfileArchetype result = ProfileArchetypeService.resolve(
                ProfileArchetype.ROOKIE, 2, 200, Wristband.ROOKIE,
                1000, 0, 5, 0.0, 1, 0, 0);
        assertThat(result).isEqualTo(ProfileArchetype.ROOKIE);
    }

    @Test
    void redeemedPrizesCountTowardDropHunter() {
        ProfileArchetype result = ProfileArchetypeService.resolve(
                ProfileArchetype.ROOKIE, 2, 250, Wristband.ROOKIE,
                200, 0, 5, 0.0, 0, 0, 3);
        assertThat(result).isEqualTo(ProfileArchetype.DROP_HUNTER);
    }

    @Test
    void hysteresisPreventsFlippingOnSmallMargin() {
        // NIGHT_SCOUT at 50% discovery => score 65.0
        // SQUAD_CAPTAIN with 3 members => score 66.0 (only +1 lead, below HYSTERESIS_MARGIN=10)
        ProfileArchetype kept = ProfileArchetypeService.resolve(
                ProfileArchetype.NIGHT_SCOUT, 2, 300, Wristband.ROOKIE,
                1000, 0, 5, 50.0, 3, 0, 0);
        assertThat(kept).isEqualTo(ProfileArchetype.NIGHT_SCOUT);

        // SQUAD_CAPTAIN with 4 members => score 88.0 (+23 lead >= 10) => switches
        ProfileArchetype switched = ProfileArchetypeService.resolve(
                ProfileArchetype.NIGHT_SCOUT, 2, 300, Wristband.ROOKIE,
                1000, 0, 5, 50.0, 4, 0, 0);
        assertThat(switched).isEqualTo(ProfileArchetype.SQUAD_CAPTAIN);
    }

    @Test
    void zeroMaxHypeAndXpOnlyLevelingHandledSafely() {
        ProfileArchetype lowLevel = ProfileArchetypeService.resolve(
                ProfileArchetype.ROOKIE, 2, 250, Wristband.ROOKIE,
                1000, 0, 0, Double.NaN, 0, 0, 0);
        ProfileArchetype midLevel = ProfileArchetypeService.resolve(
                ProfileArchetype.ROOKIE, 4, 900, Wristband.MAINSTAGE,
                1000, 0, 0, 0.0, 0, 0, 0);
        assertThat(lowLevel).isEqualTo(ProfileArchetype.ROOKIE);
        assertThat(midLevel).isEqualTo(ProfileArchetype.PARTY_SOUL);
    }
}
