package com.example.backend.squad;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.example.backend.common.persistence.BaseEntity;
import com.example.backend.user.User;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

/**
 * A group of up to {@value #MAX_MEMBERS} friends exploring the festival together. One member is
 * the leader (who can remove members or delete the squad). Others join with {@code joinCode}.
 *
 * <p>The leader is also a member row. A user belongs to at most one squad: enforced by the
 * unique {@code user_id} in {@code squad_members}.
 */
@Entity
@Table(name = "squads", indexes = @Index(name = "idx_squads_leader", columnList = "leader_id"))
public class Squad extends BaseEntity {

    /** Leader included. */
    public static final int MAX_MEMBERS = 6;
    public static final int MAX_NAME_LENGTH = 40;

    @Column(nullable = false, length = MAX_NAME_LENGTH)
    private String name;

    /** Shared to invite people, e.g. {@code 7Q2K9F}. */
    @Column(nullable = false, unique = true, length = 12)
    private String joinCode;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "leader_id", nullable = false)
    private User leader;

    /** Oldest member first. Saved and deleted with the squad. */
    @OneToMany(mappedBy = "squad", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("createdAt asc")
    private List<SquadMember> members = new ArrayList<>();

    protected Squad() {
        // for JPA
    }

    /** A new squad led by {@code leader}, who is added as its first member. */
    public Squad(String name, String joinCode, User leader) {
        this.name = name;
        this.joinCode = joinCode;
        this.leader = leader;
        addMember(leader);
    }

    /** @throws IllegalStateException if the squad already has {@value #MAX_MEMBERS} members */
    public SquadMember addMember(User user) {
        if (isFull()) {
            throw new IllegalStateException("Squad " + getId() + " is full");
        }
        SquadMember member = new SquadMember(this, user);
        members.add(member);
        return member;
    }

    /** Removes {@code userId}'s membership (deleted on flush). Doesn't change the leader. */
    public void removeMember(UUID userId) {
        members.removeIf(member -> member.getUser().getId().equals(userId));
    }

    /** The longest-standing member other than the leader, to take over when the leader leaves. */
    public Optional<User> nextLeaderCandidate() {
        return members.stream()
                .map(SquadMember::getUser)
                .filter(user -> !user.getId().equals(leader.getId()))
                .findFirst();
    }

    public boolean isFull() {
        return members.size() >= MAX_MEMBERS;
    }

    public boolean isLeader(UUID userId) {
        return leader.getId().equals(userId);
    }

    public boolean hasMember(UUID userId) {
        return members.stream().anyMatch(member -> member.getUser().getId().equals(userId));
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getJoinCode() {
        return joinCode;
    }

    public User getLeader() {
        return leader;
    }

    /** Must already be a member. */
    public void setLeader(User leader) {
        if (!hasMember(leader.getId())) {
            throw new IllegalArgumentException("The leader must be a member of the squad");
        }
        this.leader = leader;
    }

    /** Read-only view, oldest first; change membership through {@link #addMember} / {@link #removeMember}. */
    public List<SquadMember> getMembers() {
        return Collections.unmodifiableList(members);
    }
}
