package com.example.backend.user;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

/** Pass emails and usernames lowercase: that's how {@link User} stores them. */
public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByEmail(String email);

    Optional<User> findByUsername(String username);

    boolean existsByEmail(String email);

    boolean existsByUsername(String username);

    /**
     * Users whose username or display name contains {@code pattern} (a lowercase LIKE pattern
     * escaped with {@code \}), except {@code excludeId}. Usernames starting with the text come
     * first, then by username. {@code page} sets the limit.
     */
    @Query("""
            select u from User u
            where u.id <> :excludeId
              and (u.username like :contains escape '\\' or lower(u.displayName) like :contains escape '\\')
            order by case when u.username like :startsWith escape '\\' then 0 else 1 end, u.username
            """)
    List<User> search(UUID excludeId, String contains, String startsWith, Pageable page);

    /**
     * Ids of users {@code userId} could befriend: not themselves, and no friendship row with them
     * that is accepted, pending or blocked (declined ones may ask again).
     */
    @Query("""
            select u.id from User u
            where u.id <> :userId
              and not exists (
                select 1 from Friendship f
                where ((f.userA.id = :userId and f.userB = u) or (f.userB.id = :userId and f.userA = u))
                  and f.status in (
                    com.example.backend.friendship.FriendshipStatus.ACCEPTED,
                    com.example.backend.friendship.FriendshipStatus.PENDING,
                    com.example.backend.friendship.FriendshipStatus.BLOCKED)
              )
            """)
    List<UUID> findSuggestionCandidateIds(UUID userId);

    /**
     * {@code userId}'s friends who aren't members of {@code squadId}, whose username or display name
     * matches {@code contains} (a lowercase LIKE pattern escaped with {@code \}; {@code %} for all),
     * by name.
     */
    @Query(value = """
            select u from User u, Friendship f
            where f.status = com.example.backend.friendship.FriendshipStatus.ACCEPTED
              and ((f.userA.id = :userId and f.userB = u) or (f.userB.id = :userId and f.userA = u))
              and not exists (select 1 from SquadMember m where m.user = u and m.squad.id = :squadId)
              and (u.username like :contains escape '\\' or lower(u.displayName) like :contains escape '\\')
            order by lower(u.displayName), u.username
            """, countQuery = """
            select count(u) from User u, Friendship f
            where f.status = com.example.backend.friendship.FriendshipStatus.ACCEPTED
              and ((f.userA.id = :userId and f.userB = u) or (f.userB.id = :userId and f.userA = u))
              and not exists (select 1 from SquadMember m where m.user = u and m.squad.id = :squadId)
              and (u.username like :contains escape '\\' or lower(u.displayName) like :contains escape '\\')
            """)
    Page<User> findFriendsNotInSquad(UUID userId, UUID squadId, String contains, Pageable page);
}
