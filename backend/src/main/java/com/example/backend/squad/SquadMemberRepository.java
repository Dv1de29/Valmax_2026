package com.example.backend.squad;

import java.util.Collection;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

/** Memberships are saved through their squad (cascade); this is for lookups. */
public interface SquadMemberRepository extends JpaRepository<SquadMember, UUID> {

    /** {@code userId}'s membership with its squad loaded, if they're in one. */
    @Query("select m from SquadMember m join fetch m.squad where m.user.id = :userId")
    Optional<SquadMember> findByUserId(UUID userId);

    boolean existsByUserId(UUID userId);

    /** Which of {@code userIds} are in some squad (any squad). */
    @Query("select m.user.id from SquadMember m where m.user.id in :userIds")
    Set<UUID> findUserIdsInAnySquad(Collection<UUID> userIds);

    long countBySquadId(UUID squadId);
}
