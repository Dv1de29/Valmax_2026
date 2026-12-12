package com.example.backend.squad;

import java.security.SecureRandom;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.error.ApiException;
import com.example.backend.common.error.ConflictException;
import com.example.backend.common.error.NotFoundException;
import com.example.backend.common.persistence.LikePatterns;
import com.example.backend.common.realtime.UserSocketEvent;
import com.example.backend.common.web.PageResponse;
import com.example.backend.friendship.FriendshipRepository;
import com.example.backend.friendship.FriendshipStatus;
import com.example.backend.squad.dto.InvitableFriendResponse;
import com.example.backend.squad.dto.SquadInviteResponse;
import com.example.backend.squad.dto.SquadResponse;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;
import com.example.backend.user.dto.UserSummaryResponse;

/**
 * Squads: create, join by code, invite friends (they accept or decline), leave, remove a member, delete.
 *
 * <p>Rules: a user is in at most one squad; a squad has at most {@value Squad#MAX_MEMBERS} members
 * (leader included); only the leader removes members or deletes the squad; when the leader
 * leaves, the longest-standing member takes over (or the squad is deleted if they were alone).
 */
@Service
public class SquadService {

    /** No 0/O or 1/I, so codes are easy to read out loud. */
    private static final String CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int CODE_LENGTH = 6;
    /** Codes may be shared as "VALMAX-7Q2K9F"; the prefix is optional when joining. */
    private static final String CODE_PREFIX = "VALMAX-";

    private final SquadRepository squads;
    private final SquadMemberRepository memberships;
    private final SquadInviteRepository invites;
    private final UserRepository users;
    /** Socket event to the person invited: {@code { invite: SquadInviteResponse }}. */
    public static final String SQUAD_INVITE = "SQUAD_INVITE";
    /** Socket event to a member the leader removed: {@code { squadName, by: UserSummaryResponse }}. */
    public static final String SQUAD_KICKED = "SQUAD_KICKED";
    /** Socket event to the other members when the leader deletes the squad: {@code { squadName, by }}. */
    public static final String SQUAD_DELETED = "SQUAD_DELETED";

    private final FriendshipRepository friendships;
    private final ApplicationEventPublisher events;
    private final SecureRandom random = new SecureRandom();

    public SquadService(
            SquadRepository squads,
            SquadMemberRepository memberships,
            SquadInviteRepository invites,
            UserRepository users,
            FriendshipRepository friendships,
            ApplicationEventPublisher events) {
        this.squads = squads;
        this.memberships = memberships;
        this.invites = invites;
        this.users = users;
        this.friendships = friendships;
        this.events = events;
    }

    /** The squad {@code me} is in. */
    @Transactional(readOnly = true)
    public SquadResponse getMySquad(UUID me) {
        return SquadResponse.from(findMySquad(me));
    }

    /** Creates a squad led by {@code me}. */
    @Transactional
    public SquadResponse create(UUID me, String name) {
        ensureNotInSquad(me);
        User leader = users.findById(me).orElseThrow(() -> new NotFoundException("User", me));
        Squad squad = squads.save(new Squad(name.trim(), newJoinCode(), leader));
        invites.deleteAllForInvitee(me); // in a squad now: pending invites no longer apply
        return SquadResponse.from(squad);
    }

    /** Joins the squad with {@code code}. */
    @Transactional
    public SquadResponse join(UUID me, String code) {
        ensureNotInSquad(me);
        UUID squadId = squads.findByJoinCode(normalizeCode(code))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "squad_not_found", "No squad has that code."))
                .getId();
        // Lock the squad so parallel joins can't both see 5 members and make it 7.
        Squad squad = squads.findByIdForUpdate(squadId).orElseThrow();
        if (squad.isFull()) {
            throw squadFull();
        }
        squad.addMember(users.getReferenceById(me));
        invites.deleteAllForInvitee(me); // in a squad now: pending invites no longer apply
        return SquadResponse.from(squad);
    }

    /**
     * My friends who aren't in my squad, matching {@code query} (username or name, case-insensitive,
     * leading {@code @} ignored; blank = all), by name. Each says whether an invite can be sent and,
     * if not, why: they're in a squad already, or already have a pending invite to mine.
     */
    @Transactional(readOnly = true)
    public PageResponse<InvitableFriendResponse> listInvitableFriends(UUID me, String query, int page, int size) {
        Squad squad = findMySquad(me);
        Page<User> friends = users.findFriendsNotInSquad(
                me, squad.getId(), LikePatterns.contains(LikePatterns.normalize(query)), PageRequest.of(page, size));
        List<UUID> ids = friends.map(User::getId).toList();
        Set<UUID> inSquad = ids.isEmpty() ? Set.of() : memberships.findUserIdsInAnySquad(ids);
        Set<UUID> invited = ids.isEmpty() ? Set.of() : invites.findInvitedUserIds(squad.getId(), ids);
        return PageResponse.of(friends, friend -> {
            CannotInviteReason reason = inSquad.contains(friend.getId()) ? CannotInviteReason.IN_SQUAD
                    : invited.contains(friend.getId()) ? CannotInviteReason.ALREADY_INVITED
                    : null;
            return InvitableFriendResponse.of(UserSummaryResponse.from(friend), reason);
        });
    }

    /**
     * Invites one of my friends to my squad (any member may). They must be an accepted friend, not in
     * any squad, not already invited, and the squad must have room. They join by accepting.
     */
    @Transactional
    public SquadInviteResponse invite(UUID me, UUID friendId) {
        if (me.equals(friendId)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "cannot_invite_self", "You're already in your squad.");
        }
        Squad squad = findMySquad(me);
        if (squad.isFull()) {
            throw squadFull();
        }
        boolean areFriends = friendships.findPair(me, friendId)
                .filter(friendship -> friendship.getStatus() == FriendshipStatus.ACCEPTED)
                .isPresent();
        if (!areFriends) {
            throw new ApiException(HttpStatus.FORBIDDEN, "not_friends", "You can only invite your friends.");
        }
        if (memberships.existsByUserId(friendId)) {
            throw new ConflictException("user_in_squad", "They're already in a squad.");
        }
        if (invites.existsBySquadIdAndInviteeId(squad.getId(), friendId)) {
            throw new ConflictException("already_invited", "They already have an invite to your squad.");
        }
        SquadInvite invite = invites.save(
                new SquadInvite(squad, users.getReferenceById(friendId), users.getReferenceById(me)));
        SquadInviteResponse response = SquadInviteResponse.from(invite);
        events.publishEvent(new UserSocketEvent(List.of(friendId), SQUAD_INVITE, Map.of("invite", response)));
        return response;
    }

    /** Invites waiting for my answer, newest first. */
    @Transactional(readOnly = true)
    public List<SquadInviteResponse> listMyInvites(UUID me) {
        return invites.findPendingFor(me).stream().map(SquadInviteResponse::from).toList();
    }

    /**
     * Accepts an invite: I join that squad and my other invites are dropped. If the squad filled up
     * meanwhile it fails with {@code squad_full} and the invite stays (a spot may free up).
     */
    @Transactional
    public SquadResponse acceptInvite(UUID me, UUID inviteId) {
        SquadInvite invite = findMyInvite(me, inviteId);
        ensureNotInSquad(me);
        Squad squad = squads.findByIdForUpdate(invite.getSquad().getId()).orElseThrow();
        if (squad.isFull()) {
            throw squadFull();
        }
        squad.addMember(users.getReferenceById(me));
        invites.deleteAllForInvitee(me);
        return SquadResponse.from(squad);
    }

    /** Declines (deletes) an invite. The squad can invite me again later. */
    @Transactional
    public void declineInvite(UUID me, UUID inviteId) {
        invites.delete(findMyInvite(me, inviteId));
    }

    /** Leaves my squad. A leaving leader hands over to the longest-standing member, or deletes a solo squad. */
    @Transactional
    public void leave(UUID me) {
        Squad squad = lockMySquad(me);
        if (squad.isLeader(me)) {
            var nextLeader = squad.nextLeaderCandidate();
            if (nextLeader.isEmpty()) {
                invites.deleteAllForSquad(squad.getId());
                squads.delete(squad);
                return;
            }
            squad.setLeader(nextLeader.get());
        }
        squad.removeMember(me);
    }

    /** The leader removes another member. */
    @Transactional
    public SquadResponse removeMember(UUID me, UUID memberId) {
        Squad squad = lockMySquad(me);
        ensureLeader(squad, me);
        if (me.equals(memberId)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "cannot_remove_self",
                    "To leave your own squad, use Leave (or delete the squad).");
        }
        if (!squad.hasMember(memberId)) {
            throw new NotFoundException("That person isn't in your squad.");
        }
        squad.removeMember(memberId);
        events.publishEvent(new UserSocketEvent(List.of(memberId), SQUAD_KICKED, removedFields(squad, me)));
        return SquadResponse.from(squad);
    }

    /** The leader deletes the squad; everyone in it is free to join or create another. */
    @Transactional
    public void delete(UUID me) {
        Squad squad = lockMySquad(me);
        ensureLeader(squad, me);
        List<UUID> others = squad.getMembers().stream()
                .map(member -> member.getUser().getId())
                .filter(userId -> !userId.equals(me))
                .toList();
        events.publishEvent(new UserSocketEvent(others, SQUAD_DELETED, removedFields(squad, me)));
        invites.deleteAllForSquad(squad.getId());
        squads.delete(squad);
    }

    /** What a member taken out of a squad is told: which squad, and by whom. */
    private Map<String, Object> removedFields(Squad squad, UUID leaderId) {
        return Map.of("squadName", squad.getName(), "by", UserSummaryResponse.from(users.getReferenceById(leaderId)));
    }

    private Squad findMySquad(UUID me) {
        return memberships.findByUserId(me)
                .map(SquadMember::getSquad)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "not_in_squad", "You're not in a squad."));
    }

    private SquadInvite findMyInvite(UUID me, UUID inviteId) {
        return invites.findById(inviteId)
                .filter(invite -> invite.getInvitee().getId().equals(me))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "invite_not_found", "That invite no longer exists."));
    }

    private static ConflictException squadFull() {
        return new ConflictException("squad_full", "This squad is full (" + Squad.MAX_MEMBERS + " members).");
    }

    private Squad lockMySquad(UUID me) {
        return squads.findByIdForUpdate(findMySquad(me).getId()).orElseThrow();
    }

    private void ensureNotInSquad(UUID me) {
        if (memberships.existsByUserId(me)) {
            throw new ConflictException("already_in_squad", "You're already in a squad. Leave it first.");
        }
    }

    private static void ensureLeader(Squad squad, UUID me) {
        if (!squad.isLeader(me)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "not_leader", "Only the squad leader can do that.");
        }
    }

    /** A random unused code. 32^6 ≈ 1 billion combinations, so a retry is rare. */
    private String newJoinCode() {
        String code;
        do {
            StringBuilder builder = new StringBuilder(CODE_LENGTH);
            for (int i = 0; i < CODE_LENGTH; i++) {
                builder.append(CODE_ALPHABET.charAt(random.nextInt(CODE_ALPHABET.length())));
            }
            code = builder.toString();
        } while (squads.existsByJoinCode(code));
        return code;
    }

    /** " valmax-7q2k9f " → "7Q2K9F". */
    private static String normalizeCode(String code) {
        String upper = code.trim().toUpperCase(Locale.ROOT);
        return upper.startsWith(CODE_PREFIX) ? upper.substring(CODE_PREFIX.length()) : upper;
    }
}
