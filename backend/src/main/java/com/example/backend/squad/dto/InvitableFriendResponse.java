package com.example.backend.squad.dto;

import com.example.backend.squad.CannotInviteReason;
import com.example.backend.user.dto.UserSummaryResponse;

/**
 * A friend who isn't in my squad, as listed when inviting.
 * Mirrored by {@code InvitableFriendApiResponse} in {@code Valmax/src/services/api/api.types.ts}.
 *
 * @param canInvite whether an invite can be sent now
 * @param reason    why not, when {@code canInvite} is false ({@code null} otherwise)
 */
public record InvitableFriendResponse(UserSummaryResponse user, boolean canInvite, CannotInviteReason reason) {

    public static InvitableFriendResponse of(UserSummaryResponse user, CannotInviteReason reason) {
        return new InvitableFriendResponse(user, reason == null, reason);
    }
}
