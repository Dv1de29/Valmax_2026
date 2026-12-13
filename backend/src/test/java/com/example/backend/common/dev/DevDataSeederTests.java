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
    void seedsAccountsStoreStaffAndTheDemoSquadOnceWithTheDevPassword() {
        // Already ran on startup; running again must not duplicate anything.
        seeder.run(new DefaultApplicationArguments());

        assertThat(users.count()).isEqualTo(13);
        assertThat(DevDataSeeder.PROFILES).hasSize(13);
        DevDataSeeder.PROFILES.forEach(profile -> {
            var user = users.findByEmail(profile.email()).orElseThrow();
            assertThat(user.getUsername()).isEqualTo(profile.username());
            // Organization members' role comes from the organization (checked below).
            if (!DevDataSeeder.ORGANIZATION_MEMBERS.contains(profile.username())) {
                assertThat(user.getRole()).isEqualTo(profile.role());
            }
            assertThat(passwordEncoder.matches(DevDataSeeder.DEMO_PASSWORD, user.getPasswordHash())).isTrue();
        });
        assertThat(users.findByEmail(DevDataSeeder.ADMIN_EMAIL))
                .isPresent()
                .get()
                .extracting(u -> u.getRole())
                .isEqualTo(UserRole.ADMIN);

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

        // The organizers plus the demo quest board's sponsor.
        assertThat(organizations.count()).isEqualTo(2);
        assertThat(organizations.findByName(DevQuestSeeder.SPONSOR_NAME)).get()
                .satisfies(sponsor -> assertThat(sponsor.isSponsor()).isTrue());
        var organization = organizations.findByName(DevDataSeeder.ORGANIZATION_NAME).orElseThrow();
        DevDataSeeder.ORGANIZATION_MEMBERS.forEach(username ->
                assertThat(users.findByUsername(username).orElseThrow())
                        .satisfies(member -> assertThat(member.isMemberOf(organization)).isTrue())
                        .extracting(User::getRole).isEqualTo(UserRole.ORGANIZATION_MEMBER));
        assertThat(demo.getOrganization()).isNull();
    }
}
