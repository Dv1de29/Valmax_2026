package com.example.backend.prize;

/** Where a won prize's voucher stands. Worked out from {@code usedAt} and {@code expiresAt}, not stored. */
public enum VoucherStatus {
    /** Can still be shown at the stand. */
    ACTIVE,
    /** Scanned and redeemed at the stand. */
    USED,
    /** Past {@code expiresAt} without being used. */
    EXPIRED
}
