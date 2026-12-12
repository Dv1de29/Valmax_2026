package com.example.backend.squad.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.example.backend.squad.Squad;
import com.example.backend.squad.SquadMultipliers;
import com.example.backend.user.dto.UserSummaryResponse;

/**
 * The caller's squad. Only ever returned to its members (it includes the join code).
 * Mirrored by {@code SquadApiResponse} in {@code Valmax/src/services/api/api.types.ts}.
 *
 * @param joinCode        share it to invite people ({@code POST /api/squads/join})
 * @param members         oldest first, leader included
 * @param maxMembers      the limit, leader included
 * @param multiplierTiers XP multiplier per squad size, ascending; the app highlights the one that
 *                        applies (highest {@code minMembers} reached)
 */
public record SquadResponse(
        UUID id,
        String name,
        String joinCode,
        UserSummaryResponse leader,
        List<SquadMemberResponse> members,
        int maxMembers,
        List<SquadMultipliers.Tier> multiplierTiers,
        Instant createdAt) {

    public static SquadResponse from(Squad squad) {
        return new SquadResponse(
                squad.getId(),
                squad.getName(),
                squad.getJoinCode(),
                UserSummaryResponse.from(squad.getLeader()),
                squad.getMembers().stream()
                        .map(member -> new SquadMemberResponse(
                                UserSummaryResponse.from(member.getUser()),
                                squad.isLeader(member.getUser().getId()),
                                member.getJoinedAt()))
                        .toList(),
                Squad.MAX_MEMBERS,
                SquadMultipliers.TIERS,
                squad.getCreatedAt());
    }
}
