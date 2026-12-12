package com.example.backend.squad.dto;

import java.time.Instant;
import java.util.UUID;

import com.example.backend.squad.Squad;
import com.example.backend.squad.SquadInvite;
import com.example.backend.user.dto.UserSummaryResponse;

/**
 * A pending squad invite, as seen by the person invited (or right after sending it).
 * No join code: they get in by accepting. Mirrored by {@code SquadInviteApiResponse} in the app.
 *
 * @param id          use it to accept or decline
 * @param memberCount current members of the squad
 */
public record SquadInviteResponse(
        UUID id,
        UUID squadId,
        String squadName,
        int memberCount,
        int maxMembers,
        UserSummaryResponse leader,
        UserSummaryResponse invitee,
        UserSummaryResponse invitedBy,
        Instant createdAt) {

    public static SquadInviteResponse from(SquadInvite invite) {
        Squad squad = invite.getSquad();
        return new SquadInviteResponse(
                invite.getId(),
                squad.getId(),
                squad.getName(),
                squad.getMembers().size(),
                Squad.MAX_MEMBERS,
                UserSummaryResponse.from(squad.getLeader()),
                UserSummaryResponse.from(invite.getInvitee()),
                UserSummaryResponse.from(invite.getInvitedBy()),
                invite.getCreatedAt());
    }
}
