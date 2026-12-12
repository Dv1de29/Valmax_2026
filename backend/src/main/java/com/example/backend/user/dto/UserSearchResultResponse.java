package com.example.backend.user.dto;

import com.example.backend.friendship.FriendRelationship;

/**
 * One user search hit: their public profile plus how they relate to the searcher.
 * Mirrored by {@code UserSearchResultApiResponse} in {@code Valmax/src/services/api/api.types.ts}.
 */
public record UserSearchResultResponse(UserSummaryResponse user, FriendRelationship relationship) {
}
