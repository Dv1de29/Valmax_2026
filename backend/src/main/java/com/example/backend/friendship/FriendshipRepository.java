package com.example.backend.friendship;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface FriendshipRepository extends JpaRepository<Friendship, UUID> {

    Optional<Friendship> findByUserAIdAndUserBId(UUID userAId, UUID userBId);

    /** The row for two users, whichever order they're given in (rows store the smaller id first). */
    default Optional<Friendship> findPair(UUID oneUserId, UUID otherUserId) {
        return oneUserId.compareTo(otherUserId) < 0
                ? findByUserAIdAndUserBId(oneUserId, otherUserId)
                : findByUserAIdAndUserBId(otherUserId, oneUserId);
    }

    /** {@code userId}'s friends, ordered by the friend's name; both users loaded. */
    @Query(value = """
            select f from Friendship f
            join fetch f.userA join fetch f.userB
            where (f.userA.id = :userId or f.userB.id = :userId) and f.status = com.example.backend.friendship.FriendshipStatus.ACCEPTED
            order by lower(case when f.userA.id = :userId then f.userB.displayName else f.userA.displayName end)
            """, countQuery = """
            select count(f) from Friendship f
            where (f.userA.id = :userId or f.userB.id = :userId) and f.status = com.example.backend.friendship.FriendshipStatus.ACCEPTED
            """)
    Page<Friendship> findFriends(UUID userId, Pageable page);

    /** Pending requests sent TO {@code userId}, newest first. */
    @Query(value = """
            select f from Friendship f
            join fetch f.userA join fetch f.userB
            where (f.userA.id = :userId or f.userB.id = :userId)
              and f.status = com.example.backend.friendship.FriendshipStatus.PENDING and f.requestedBy.id <> :userId
            order by f.createdAt desc
            """, countQuery = """
            select count(f) from Friendship f
            where (f.userA.id = :userId or f.userB.id = :userId)
              and f.status = com.example.backend.friendship.FriendshipStatus.PENDING and f.requestedBy.id <> :userId
            """)
    Page<Friendship> findIncomingRequests(UUID userId, Pageable page);

    /** Pending requests sent BY {@code userId}, newest first. */
    @Query(value = """
            select f from Friendship f
            join fetch f.userA join fetch f.userB
            where f.requestedBy.id = :userId and f.status = com.example.backend.friendship.FriendshipStatus.PENDING
            order by f.createdAt desc
            """, countQuery = """
            select count(f) from Friendship f
            where f.requestedBy.id = :userId and f.status = com.example.backend.friendship.FriendshipStatus.PENDING
            """)
    Page<Friendship> findOutgoingRequests(UUID userId, Pageable page);

    /** Rows between {@code userId} and any of {@code otherIds} (any status). */
    @Query("""
            select f from Friendship f
            where (f.userA.id = :userId and f.userB.id in :otherIds)
               or (f.userB.id = :userId and f.userA.id in :otherIds)
            """)
    List<Friendship> findBetween(UUID userId, Collection<UUID> otherIds);
}
