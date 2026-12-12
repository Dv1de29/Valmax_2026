package com.example.backend.squad;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class SquadMultipliersTests {

    @Test
    void appliesTheHighestTierReached() {
        assertThat(SquadMultipliers.forMemberCount(1)).isEqualTo(1.0);
        assertThat(SquadMultipliers.forMemberCount(2)).isEqualTo(1.3);
        assertThat(SquadMultipliers.forMemberCount(4)).isEqualTo(1.5);
        assertThat(SquadMultipliers.forMemberCount(Squad.MAX_MEMBERS)).isEqualTo(1.7);
    }

    @Test
    void tiersAscendAndFitTheSquadSize() {
        var tiers = SquadMultipliers.TIERS;
        for (int i = 1; i < tiers.size(); i++) {
            assertThat(tiers.get(i).minMembers()).isGreaterThan(tiers.get(i - 1).minMembers());
            assertThat(tiers.get(i).multiplier()).isGreaterThan(tiers.get(i - 1).multiplier());
        }
        assertThat(tiers.get(tiers.size() - 1).minMembers()).isLessThanOrEqualTo(Squad.MAX_MEMBERS);
    }
}
