package com.example.backend.friendship;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.error.ApiException;
import com.example.backend.common.error.ConflictException;
import com.example.backend.common.error.NotFoundException;
import com.example.backend.common.realtime.UserSocketEvent;
import com.example.backend.common.web.PageResponse;
import com.example.backend.friendship.dto.FriendshipResponse;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;
import com.example.backend.user.dto.UserSearchResultResponse;
import com.example.backend.user.dto.UserSummaryResponse;

/**
 * Friend requests and friendships. One {@link Friendship} row per pair of users holds the
 * whole history: PENDING → ACCEPTED, or PENDING → DECLINED → (new request) PENDING.
 *
 * <p>A request only shows to the two users involved; anyone else gets 404 for it.
 */
@Service
public class FriendshipService {

    /** Socket event to the person asked: {@code { from: UserSummaryResponse }}. */
    public static final String FRIEND_REQUEST = "FRIEND_REQUEST";
    /** Socket event to the friend I removed: {@code { by: UserSummaryResponse }}. */
    public static final String FRIEND_REMOVED = "FRIEND_REMOVED";

    private final FriendshipRepository friendships;
    private final UserRepository users;
    private final ApplicationEventPublisher events;

    public FriendshipService(FriendshipRepository friendships, UserRepository users, ApplicationEventPublisher events) {
        this.friendships = friendships;
        this.users = users;
        this.events = events;
    }

    /** My friends, by name. Pages are zero-based. */
    @Transactional(readOnly = true)
    public PageResponse<FriendshipResponse> listFriends(UUID me, int page, int size) {
        return PageResponse.of(friendships.findFriends(me, PageRequest.of(page, size)), f -> FriendshipResponse.of(f, me));
    }

    /** Requests waiting for my answer, newest first. */
    @Transactional(readOnly = true)
    public PageResponse<FriendshipResponse> listIncomingRequests(UUID me, int page, int size) {
        return PageResponse.of(
                friendships.findIncomingRequests(me, PageRequest.of(page, size)), f -> FriendshipResponse.of(f, me));
    }

    /** Requests I sent that are still pending, newest first. */
    @Transactional(readOnly = true)
    public PageResponse<FriendshipResponse> listOutgoingRequests(UUID me, int page, int size) {
        return PageResponse.of(
                friendships.findOutgoingRequests(me, PageRequest.of(page, size)), f -> FriendshipResponse.of(f, me));
    }

    /**
     * Up to {@code limit} random people {@code me} could add: not me, not already friends, no
     * pending request either way, not blocked (declined ones may appear again). Random for now;
     * later this can rank by mutual friends or festival activity.
     */
    @Transactional(readOnly = true)
    public List<UserSearchResultResponse> suggested(UUID me, int limit) {
        List<UUID> candidates = new ArrayList<>(users.findSuggestionCandidateIds(me));
        Collections.shuffle(candidates);
        List<UUID> picked = candidates.subList(0, Math.min(limit, candidates.size()));

        Map<UUID, User> byId = users.findAllById(picked).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));
        return picked.stream()
                .map(byId::get)
                .filter(Objects::nonNull)
                .map(user -> new UserSearchResultResponse(UserSummaryResponse.from(user), FriendRelationship.NONE))
                .toList();
    }

    /**
     * Sends a friend request to {@code targetId}. If they had already sent me one, we become
     * friends right away. A declined pair can be asked again.
     */
    @Transactional
    public FriendshipResponse sendRequest(UUID me, UUID targetId) {
        if (me.equals(targetId)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "cannot_befriend_self", "You can't add yourself.");
        }
        User target = users.findById(targetId).orElseThrow(() -> new NotFoundException("User", targetId));
        User requester = users.getReferenceById(me);

        Friendship friendship = friendships.findPair(me, targetId).orElse(null);
        if (friendship == null) {
            friendship = friendships.save(Friendship.request(requester, target));
            notifyRequest(requester, targetId);
        } else {
            switch (friendship.getStatus()) {
                case ACCEPTED -> throw new ConflictException("already_friends", "You're already friends.");
                case BLOCKED -> throw new ConflictException(
                        "cannot_send_request", "You can't send a friend request to this user.");
                case PENDING -> {
                    if (friendship.isRequestedBy(me)) {
                        throw new ConflictException("request_already_sent", "Friend request already sent.");
                    }
                    friendship.accept(Instant.now()); // they asked first: that's a yes
                }
                case DECLINED -> {
                    friendship.reopen(requester);
                    notifyRequest(requester, targetId);
                }
            }
        }
        return FriendshipResponse.of(friendship, me);
    }

    private void notifyRequest(User requester, UUID targetId) {
        events.publishEvent(new UserSocketEvent(
                List.of(targetId), FRIEND_REQUEST, Map.of("from", UserSummaryResponse.from(requester))));
    }

    /** Accepts a request sent to me. */
    @Transactional
    public FriendshipResponse accept(UUID me, UUID friendshipId) {
        Friendship friendship = findPendingSentTo(me, friendshipId);
        friendship.accept(Instant.now());
        return FriendshipResponse.of(friendship, me);
    }

    /** Declines a request sent to me. They can ask again later. */
    @Transactional
    public void decline(UUID me, UUID friendshipId) {
        findPendingSentTo(me, friendshipId).decline(Instant.now());
    }

    /** Withdraws a request I sent that hasn't been answered. */
    @Transactional
    public void cancel(UUID me, UUID friendshipId) {
        Friendship friendship = findPending(me, friendshipId);
        if (!friendship.isRequestedBy(me)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "not_requester", "Only the sender can cancel a request.");
        }
        friendships.delete(friendship);
    }

    /** Ends a friendship. Either user can then send a new request. */
    @Transactional
    public void removeFriend(UUID me, UUID friendUserId) {
        Friendship friendship = friendships.findPair(me, friendUserId)
                .filter(found -> found.getStatus() == FriendshipStatus.ACCEPTED)
                .orElseThrow(() -> new NotFoundException("You're not friends with this user."));
        friendships.delete(friendship);
        events.publishEvent(new UserSocketEvent(List.of(friendUserId), FRIEND_REMOVED,
                Map.of("by", UserSummaryResponse.from(users.getReferenceById(me)))));
    }

    private Friendship findPendingSentTo(UUID me, UUID friendshipId) {
        Friendship friendship = findPending(me, friendshipId);
        if (friendship.isRequestedBy(me)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "not_recipient", "Only the person you asked can answer.");
        }
        return friendship;
    }

    private Friendship findPending(UUID me, UUID friendshipId) {
        Friendship friendship = friendships.findById(friendshipId)
                .filter(found -> found.involves(me))
                .orElseThrow(() -> new NotFoundException("Friend request not found."));
        if (friendship.getStatus() != FriendshipStatus.PENDING) {
            throw new ConflictException("not_pending", "This request was already answered.");
        }
        return friendship;
    }
}
