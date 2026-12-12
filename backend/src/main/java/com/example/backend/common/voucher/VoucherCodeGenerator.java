package com.example.backend.common.voucher;

import java.security.SecureRandom;
import java.util.random.RandomGenerator;

import org.springframework.stereotype.Component;

/**
 * Codes shown (as a QR) at a stand to redeem a wheel prize or a shop purchase: {@code VMX-K7P2-Q9MD}.
 * About 10^12 combinations, so a clash with a table's unique constraint is practically impossible.
 */
@Component
public class VoucherCodeGenerator {

    /** No 0/O or 1/I, so a code read out loud at a bar can't be mistyped. */
    private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private final RandomGenerator random = new SecureRandom();

    public String newCode() {
        StringBuilder code = new StringBuilder("VMX-");
        for (int i = 0; i < 8; i++) {
            if (i == 4) {
                code.append('-');
            }
            code.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
        }
        return code.toString();
    }
}
