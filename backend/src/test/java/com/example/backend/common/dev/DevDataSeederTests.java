package com.example.backend.common.dev;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.organization.OrganizationRepository;
import com.example.backend.squad.SquadInviteRepository;
import com.example.backend.squad.SquadMemberRepository;
import com.example.backend.squad.SquadRepository;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;
import com.example.backend.user.UserRole;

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
    private OrganizationRepository organizations;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Test
    @Transactional
    void seedsAccountsOrganizationsAndTheSquadOnceWithTheDevPassword() {
        // Already ran on startup; running again must not duplicate anything.
        seeder.run(new DefaultApplicationArguments());

        // 10 players + admin + staff, and 2 members for each of the 2 organizations.
        assertThat(DevDataSeeder.PLAYERS).hasSize(10);
        assertThat(DevDataSeeder.allProfiles()).hasSize(16);
        assertThat(users.count()).isEqualTo(16);
        DevDataSeeder.allProfiles().forEach(profile -> {
            var user = users.findByEmail(profile.email()).orElseThrow();
            assertThat(user.getUsername()).isEqualTo(profile.username());
            assertThat(passwordEncoder.matches(DevDataSeeder.DEV_PASSWORD, user.getPasswordHash())).isTrue();
        });
        DevDataSeeder.PLAYERS.forEach(player -> assertThat(player.email()).endsWith("@example.com"));
        assertThat(users.findByEmail(DevDataSeeder.ADMIN_EMAIL)).get().extracting(User::getRole).isEqualTo(UserRole.ADMIN);
        assertThat(users.findByEmail(DevDataSeeder.STAFF_EMAIL)).get().extracting(User::getRole).isEqualTo(UserRole.ADMIN);

        assertThat(organizations.count()).isEqualTo(2);
        assertThat(organizations.findByName(DevDataSeeder.SPONSOR_NAME)).get()
                .satisfies(sponsor -> assertThat(sponsor.isSponsor()).isTrue());
        DevDataSeeder.ORGANIZATIONS.forEach(seed -> {
            var organization = organizations.findByName(seed.name()).orElseThrow();
            assertThat(seed.members()).hasSize(2);
            seed.members().forEach(member -> {
                assertThat(member.email()).endsWith("@" + seed.domain());
                assertThat(users.findByUsername(member.username()).orElseThrow())
                        .satisfies(user -> assertThat(user.isMemberOf(organization)).isTrue())
                        .extracting(User::getRole).isEqualTo(UserRole.ORGANIZATION_MEMBER);
            });
        });
        assertThat(DevDataSeeder.SeedOrganization.domainOf("Valmax Festival")).isEqualTo("valmaxfestival.com");

        assertThat(squads.count()).isEqualTo(1);
        var leader = users.findByUsername(DevDataSeeder.MAIN_PLAYER).orElseThrow();
        var squad = squadMembers.findByUserId(leader.getId()).orElseThrow().getSquad();
        assertThat(squad.getName()).isEqualTo(DevDataSeeder.SQUAD_NAME);
        assertThat(squad.isLeader(leader.getId())).isTrue();
        assertThat(squad.getMembers()).hasSize(1 + DevDataSeeder.SQUAD_MEMBERS.size());
        assertThat(leader.getOrganization()).isNull();

        var invitee = users.findByUsername(DevDataSeeder.SQUAD_INVITEE).orElseThrow();
        assertThat(squadInvites.findPendingFor(invitee.getId()))
                .singleElement()
                .satisfies(invite -> assertThat(invite.getSquad().getId()).isEqualTo(squad.getId()));
    }
}
