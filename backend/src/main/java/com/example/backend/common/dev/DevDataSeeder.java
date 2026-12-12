package com.example.backend.common.dev;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.user.User;
import com.example.backend.user.UserRepository;
import com.example.backend.user.UserRole;

/**
 * Creates dev accounts so the app can be logged into (and has people to befriend) right away:
 * {@code demo@valmax.dev} plus 10 sample profiles, all with password {@value #DEMO_PASSWORD}.
 *
 * <p>Each account is created only if its email doesn't exist yet, so it's safe on every start
 * and new entries added here appear in existing dev databases. Enabled by
 * {@code app.dev-seed.enabled=true} (local dev only; set it to false anywhere else).
 */
@Component
@ConditionalOnProperty(name = "app.dev-seed.enabled", havingValue = "true")
public class DevDataSeeder implements ApplicationRunner {

    public static final String DEMO_EMAIL = "demo@valmax.dev";
    public static final String DEMO_PASSWORD = "password123";
    private static final String EMAIL_DOMAIN = "@valmax.dev";

    /** Login emails are {@code <username>@valmax.dev}. */
    static final List<SeedProfile> PROFILES = List.of(
            new SeedProfile("demo", "Demo User"),
            new SeedProfile("alex.rivera", "Alex Rivera"),
            new SeedProfile("maya_chen", "Maya Chen"),
            new SeedProfile("jordan.lee", "Jordan Lee"),
            new SeedProfile("sam_okafor", "Sam Okafor"),
            new SeedProfile("noor.haddad", "Noor Haddad"),
            new SeedProfile("luca.rossi", "Luca Rossi"),
            new SeedProfile("ioana.pop", "Ioana Pop"),
            new SeedProfile("kai_nakamura", "Kai Nakamura"),
            new SeedProfile("zoe.martin", "Zoe Martin"),
            new SeedProfile("andrei.ionescu", "Andrei Ionescu"),
            // Stand staff: ADMIN, so it can redeem vouchers (POST /api/vouchers/redeem).
            new SeedProfile("store.staff", "Store Staff", UserRole.ADMIN));

    private static final Logger log = LoggerFactory.getLogger(DevDataSeeder.class);

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;

    public DevDataSeeder(UserRepository users, PasswordEncoder passwordEncoder) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        List<SeedProfile> missing = PROFILES.stream()
                .filter(profile -> !users.existsByEmail(profile.email()))
                .toList();
        if (missing.isEmpty()) {
            return;
        }
        // Same password for all, so hash it once (BCrypt is deliberately slow).
        String passwordHash = passwordEncoder.encode(DEMO_PASSWORD);
        missing.forEach(profile -> {
            User user = new User(profile.email(), profile.username(), passwordHash, profile.displayName());
            user.setRole(profile.role());
            users.save(user);
        });
        log.info("Dev seed: created {} account(s) ({}, …), password {}",
                missing.size(), missing.get(0).email(), DEMO_PASSWORD);
    }

    record SeedProfile(String username, String displayName, UserRole role) {
        SeedProfile(String username, String displayName) {
            this(username, displayName, UserRole.USER);
        }

        String email() {
            return username + EMAIL_DOMAIN;
        }
    }
}
