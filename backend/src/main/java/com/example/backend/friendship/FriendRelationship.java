package com.example.backend.friendship;

import java.util.UUID;

/**
 * How another user relates to the signed-in user, e.g. to pick the button in search results
 * ("Add" / "Requested" / "Accept" / "Friends").
 */
public enum FriendRelationship {
    NONE,
    FRIENDS,
    /** I sent them a request that's still pending. */
    REQUEST_SENT,
    /** They sent me a request that's still pending. */
    REQUEST_RECEIVED;

    /** The relationship seen by {@code viewerId}; {@code null} friendship means none. */
    public static FriendRelationship of(Friendship friendship, UUID viewerId) {
        if (friendship == null) {
            return NONE;
        }
        return switch (friendship.getStatus()) {
            case ACCEPTED -> FRIENDS;
            case PENDING -> friendship.isRequestedBy(viewerId) ? REQUEST_SENT : REQUEST_RECEIVED;
            case DECLINED, BLOCKED -> NONE;
        };
    }
}
