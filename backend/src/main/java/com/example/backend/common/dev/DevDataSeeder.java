package com.example.backend.common.dev;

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

/**
 * Creates a demo account on an empty database so the app can be logged into right away.
 * Enabled by {@code app.dev-seed.enabled=true} (local dev only; set it to false anywhere else).
 */
@Component
@ConditionalOnProperty(name = "app.dev-seed.enabled", havingValue = "true")
public class DevDataSeeder implements ApplicationRunner {

    public static final String DEMO_EMAIL = "demo@valmax.dev";
    public static final String DEMO_PASSWORD = "password123";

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
        if (users.count() > 0) {
            return;
        }
        users.save(new User(DEMO_EMAIL, "demo", passwordEncoder.encode(DEMO_PASSWORD), "Demo User"));
        log.info("Dev seed: created demo account {} / {}", DEMO_EMAIL, DEMO_PASSWORD);
    }
}
