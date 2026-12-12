package com.example.backend.auth;

import java.nio.charset.StandardCharsets;
import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * {@code app.auth.*} settings.
 *
 * @param jwtSecret       HMAC key that signs access tokens; at least 32 bytes. Set a random
 *                        value via env/{@code .env} outside local dev.
 * @param accessTokenTtl  lifetime of an access token (short: it can't be revoked)
 * @param refreshTokenTtl lifetime of a refresh token (one login session on a device)
 */
@ConfigurationProperties(prefix = "app.auth")
public record AuthProperties(String jwtSecret, Duration accessTokenTtl, Duration refreshTokenTtl) {

    private static final int MIN_SECRET_BYTES = 32;

    public AuthProperties {
        if (jwtSecret == null || jwtSecret.getBytes(StandardCharsets.UTF_8).length < MIN_SECRET_BYTES) {
            throw new IllegalStateException("app.auth.jwt-secret must be at least " + MIN_SECRET_BYTES + " bytes");
        }
        accessTokenTtl = accessTokenTtl != null ? accessTokenTtl : Duration.ofMinutes(15);
        refreshTokenTtl = refreshTokenTtl != null ? refreshTokenTtl : Duration.ofDays(7);
    }
}
