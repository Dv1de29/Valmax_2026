package com.example.backend.common.security;

import java.security.SecureRandom;
import java.util.Base64;

/** Unguessable codes for QR codes and links: 256 random bits, URL-safe, 43 characters. */
public final class SecureTokens {

    private static final SecureRandom RANDOM = new SecureRandom();

    private SecureTokens() {
    }

    public static String newUrlSafeToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
