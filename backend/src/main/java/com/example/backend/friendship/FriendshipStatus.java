package com.example.backend.friendship;

public enum FriendshipStatus {
    /** Sent by {@code requestedBy}, waiting for the other user. */
    PENDING,
    ACCEPTED,
    DECLINED,
    /** One user blocked the other; no new requests between them. */
    BLOCKED
}
