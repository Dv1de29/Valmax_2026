package com.example.backend.friendship;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

/** Queries (friends of a user, pending requests) come with the friendship service. */
public interface FriendshipRepository extends JpaRepository<Friendship, UUID> {
}
