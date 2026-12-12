package com.example.backend.squad;

import java.security.SecureRandom;
import java.util.Locale;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.error.ApiException;
import com.example.backend.common.error.ConflictException;
import com.example.backend.common.error.NotFoundException;
import com.example.backend.squad.dto.SquadResponse;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;

/**
 * Squads: create, join by code, leave, remove a member, delete.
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
    private final UserRepository users;
    private final SecureRandom random = new SecureRandom();

    public SquadService(SquadRepository squads, SquadMemberRepository memberships, UserRepository users) {
        this.squads = squads;
        this.memberships = memberships;
        this.users = users;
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
            throw new ConflictException("squad_full", "This squad is full (" + Squad.MAX_MEMBERS + " members).");
        }
        squad.addMember(users.getReferenceById(me));
        return SquadResponse.from(squad);
    }

    /** Leaves my squad. A leaving leader hands over to the longest-standing member, or deletes a solo squad. */
    @Transactional
    public void leave(UUID me) {
        Squad squad = lockMySquad(me);
        if (squad.isLeader(me)) {
            var nextLeader = squad.nextLeaderCandidate();
            if (nextLeader.isEmpty()) {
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
        return SquadResponse.from(squad);
    }

    /** The leader deletes the squad; everyone in it is free to join or create another. */
    @Transactional
    public void delete(UUID me) {
        Squad squad = lockMySquad(me);
        ensureLeader(squad, me);
        squads.delete(squad);
    }

    private Squad findMySquad(UUID me) {
        return memberships.findByUserId(me)
                .map(SquadMember::getSquad)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "not_in_squad", "You're not in a squad."));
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
