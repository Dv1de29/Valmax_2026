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
    public static final String ADMIN_EMAIL = "admin@valmax.dev";
    public static final String DEMO_PASSWORD = "password123";
    private static final String EMAIL_DOMAIN = "@valmax.dev";

    /** Login emails are {@code <username>@valmax.dev}. */
    static final List<SeedProfile> PROFILES = List.of(
            new SeedProfile("admin", "Festival Admin", UserRole.ADMIN),
            new SeedProfile("demo", "Demo User", UserRole.USER),
            new SeedProfile("alex.rivera", "Alex Rivera", UserRole.USER),
            new SeedProfile("maya_chen", "Maya Chen", UserRole.USER),
            new SeedProfile("jordan.lee", "Jordan Lee", UserRole.USER),
            new SeedProfile("sam_okafor", "Sam Okafor", UserRole.USER),
            new SeedProfile("noor.haddad", "Noor Haddad", UserRole.USER),
            new SeedProfile("luca.rossi", "Luca Rossi", UserRole.USER),
            new SeedProfile("ioana.pop", "Ioana Pop", UserRole.USER),
            new SeedProfile("kai_nakamura", "Kai Nakamura", UserRole.USER),
            new SeedProfile("zoe.martin", "Zoe Martin", UserRole.USER),
            new SeedProfile("andrei.ionescu", "Andrei Ionescu", UserRole.USER));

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
        String email() {
            return username + EMAIL_DOMAIN;
        }
    }
}
