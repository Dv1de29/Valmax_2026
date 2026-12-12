package com.example.backend.friendship.dto;

import java.time.Instant;
import java.util.UUID;

import com.example.backend.friendship.FriendRelationship;
import com.example.backend.friendship.Friendship;
import com.example.backend.user.dto.UserSummaryResponse;

/**
 * A friendship or friend request, seen by one of its two users.
 * Mirrored by {@code FriendshipApiResponse} in {@code Valmax/src/services/api/api.types.ts}.
 *
 * @param id           use it to accept, decline or cancel a request
 * @param user         the other person
 * @param relationship {@code FRIENDS}, {@code REQUEST_SENT} or {@code REQUEST_RECEIVED} from the viewer's side
 * @param createdAt    when the request was first sent
 * @param respondedAt  when it was accepted or declined
 */
public record FriendshipResponse(
        UUID id,
        UserSummaryResponse user,
        FriendRelationship relationship,
        Instant createdAt,
        Instant respondedAt) {

    public static FriendshipResponse of(Friendship friendship, UUID viewerId) {
        return new FriendshipResponse(
                friendship.getId(),
                UserSummaryResponse.from(friendship.otherUser(viewerId)),
                FriendRelationship.of(friendship, viewerId),
                friendship.getCreatedAt(),
                friendship.getRespondedAt());
    }
}
