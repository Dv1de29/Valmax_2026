package com.example.backend.common.dev;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;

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
    private PasswordEncoder passwordEncoder;

    @Test
    void seedsTheDemoAccountPlusTenProfilesOnceWithTheDevPassword() {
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
        assertThat(users.findByEmail(DevDataSeeder.DEMO_EMAIL)).isPresent();
        assertThat(users.findByEmail(DevDataSeeder.ADMIN_EMAIL))
                .isPresent()
                .get()
                .extracting(u -> u.getRole())
                .isEqualTo(UserRole.ADMIN);
    }
}
