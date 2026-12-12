package com.example.backend.common.dev;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.squad.SquadInviteRepository;
import com.example.backend.squad.SquadMemberRepository;
import com.example.backend.squad.SquadRepository;
import com.example.backend.user.UserRepository;

@SpringBootTest(properties = {
    "app.dev-seed.enabled=true",
    // Own database, so users created by other test classes don't affect the count.
    "spring.datasource.url=jdbc:h2:mem:seeder-test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1"
})
class DevDataSeederTests {

    @Autowired
    private DevDataSeeder seeder;

    @Autowired
    private UserRepository users;

    @Autowired
    private SquadRepository squads;

    @Autowired
    private SquadMemberRepository squadMembers;

    @Autowired
    private SquadInviteRepository squadInvites;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Test
    @Transactional
    void seedsAccountsStoreStaffAndTheDemoSquadOnceWithTheDevPassword() {
        // Already ran on startup; running again must not duplicate anything.
        seeder.run(new DefaultApplicationArguments());

        assertThat(users.count()).isEqualTo(12);
        assertThat(DevDataSeeder.PROFILES).hasSize(12);
        DevDataSeeder.PROFILES.forEach(profile -> {
            var user = users.findByEmail(profile.email()).orElseThrow();
            assertThat(user.getUsername()).isEqualTo(profile.username());
            assertThat(user.getRole()).isEqualTo(profile.role());
            assertThat(passwordEncoder.matches(DevDataSeeder.DEMO_PASSWORD, user.getPasswordHash())).isTrue();
        });

        assertThat(squads.count()).isEqualTo(1);
        var demo = users.findByEmail(DevDataSeeder.DEMO_EMAIL).orElseThrow();
        var squad = squadMembers.findByUserId(demo.getId()).orElseThrow().getSquad();
        assertThat(squad.getName()).isEqualTo(DevDataSeeder.DEMO_SQUAD_NAME);
        assertThat(squad.isLeader(demo.getId())).isTrue();
        assertThat(squad.getMembers()).hasSize(1 + DevDataSeeder.DEMO_SQUAD_MEMBERS.size());

        var invitee = users.findByUsername(DevDataSeeder.DEMO_INVITEE).orElseThrow();
        assertThat(squadInvites.findPendingFor(invitee.getId()))
                .singleElement()
                .satisfies(invite -> assertThat(invite.getSquad().getId()).isEqualTo(squad.getId()));
    }
}
