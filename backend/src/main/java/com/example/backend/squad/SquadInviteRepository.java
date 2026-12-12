package com.example.backend.squad;

import java.util.Collection;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface SquadInviteRepository extends JpaRepository<SquadInvite, UUID> {

    /** {@code inviteeId}'s pending invites, newest first, with squad, its leader and the inviter loaded. */
    @Query("""
            select i from SquadInvite i
            join fetch i.squad s join fetch s.leader join fetch i.invitedBy
            where i.invitee.id = :inviteeId
            order by i.createdAt desc
            """)
    List<SquadInvite> findPendingFor(UUID inviteeId);

    boolean existsBySquadIdAndInviteeId(UUID squadId, UUID inviteeId);

    /** Which of {@code userIds} already have a pending invite to {@code squadId}. */
    @Query("select i.invitee.id from SquadInvite i where i.squad.id = :squadId and i.invitee.id in :userIds")
    Set<UUID> findInvitedUserIds(UUID squadId, Collection<UUID> userIds);

    /** Clears a user's invites once they're in a squad. */
    @Modifying(flushAutomatically = true)
    @Query("delete from SquadInvite i where i.invitee.id = :inviteeId")
    int deleteAllForInvitee(UUID inviteeId);

    /** Clears a squad's invites before the squad is deleted. */
    @Modifying(flushAutomatically = true)
    @Query("delete from SquadInvite i where i.squad.id = :squadId")
    int deleteAllForSquad(UUID squadId);
}
