package com.example.backend;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;

import com.example.backend.friendship.Friendship;
import com.example.backend.friendship.FriendshipStatus;
import com.example.backend.map.MapLocation;
import com.example.backend.map.MapLocationCategory;
import com.example.backend.organization.Organization;
import com.example.backend.task.Task;
import com.example.backend.task.TaskSession;
import com.example.backend.task.TaskSessionMemberStatus;
import com.example.backend.task.TaskSessionStatus;
import com.example.backend.task.TreasureHuntTask;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;
import com.example.backend.user.UserRole;

import jakarta.validation.ConstraintViolationException;

/** Saves every entity into a fresh H2 (PostgreSQL mode) and checks the model's built-in rules. */
@DataJpaTest
class PersistenceModelTests {

    @Autowired
    private TestEntityManager em;

    @Autowired
    private UserRepository users;

    private User user(String name) {
        return em.persistAndFlush(new User(name + "@Example.com", name, "hash", name));
    }

    private Organization organization() {
        return em.persistAndFlush(new Organization("Organizers"));
    }

    @Test
    void userCanBelongToAnOrganization() {
        Organization organizers = organization();
        User ana = user("ana");
        User bob = user("bob");
        ana.setOrganization(organizers);
        em.flush();
        em.clear();

        User loaded = users.findByUsername("ana").orElseThrow();
        assertThat(loaded.getOrganization().getName()).isEqualTo("Organizers");
        assertThat(loaded.isMemberOf(organizers)).isTrue();
        assertThat(users.findByUsername("bob").orElseThrow().getOrganization()).isNull();
        assertThat(bob.isMemberOf(organizers)).isFalse();
    }

    @Test
    void roleFollowsTheOrganizationButAdminStaysAdmin() {
        Organization organizers = organization();
        User ana = user("ana");
        assertThat(ana.getRole()).isEqualTo(UserRole.USER);

        ana.setOrganization(organizers);
        assertThat(ana.getRole()).isEqualTo(UserRole.ORGANIZATION_MEMBER);
        em.flush();
        em.clear();
        assertThat(users.findByUsername("ana").orElseThrow().getRole()).isEqualTo(UserRole.ORGANIZATION_MEMBER);

        User bob = user("bob");
        bob.setAdmin(true);
        bob.setOrganization(organizers);
        assertThat(bob.getRole()).isEqualTo(UserRole.ADMIN);
        bob.setAdmin(false);
        assertThat(bob.getRole()).isEqualTo(UserRole.ORGANIZATION_MEMBER);
        bob.setOrganization(null);
        assertThat(bob.getRole()).isEqualTo(UserRole.USER);
    }

    @Test
    void organizationNamesAreUnique() {
        organization();

        assertThatThrownBy(() -> em.persistAndFlush(new Organization("Organizers")))
                .rootCause().message().containsIgnoringCase("organizations");
    }

    @Test
    void everyTaskNeedsAnOrganization() {
        assertThatThrownBy(() -> new TreasureHuntTask("Find the hidden sign", 10, null))
                .isInstanceOf(NullPointerException.class);

        Task task = em.persistAndFlush(new TreasureHuntTask("Find the hidden sign", 10, organization()));
        assertThatThrownBy(() -> task.setOrganization(null)).isInstanceOf(NullPointerException.class);
        em.clear();

        assertThat(em.find(Task.class, task.getId()).getOrganization().getName()).isEqualTo("Organizers");
    }

    @Test
    void baseEntityFillsIdTimestampsAndVersion() {
        User user = user("Ana");

        assertThat(user.getId()).isNotNull();
        assertThat(user.getCreatedAt()).isNotNull();
        assertThat(user.getUpdatedAt()).isEqualTo(user.getCreatedAt());
        assertThat(user.getVersion()).isZero();
    }

    @Test
    void emailAndUsernameAreStoredLowercase() {
        user("Ana");
        em.clear();

        assertThat(users.findByEmail("ana@example.com")).isPresent();
        assertThat(users.findByUsername("ana")).isPresent();
    }

    @Test
    void friendshipPairIsStoredOnceWhoeverAsks() {
        User ana = user("ana");
        User bob = user("bob");
        Friendship request = em.persistAndFlush(Friendship.request(bob, ana));

        assertThat(request.getRequestedBy()).isEqualTo(bob);
        assertThat(request.getUserA().getId()).isLessThan(request.getUserB().getId());
        assertThat(request.getStatus()).isEqualTo(FriendshipStatus.PENDING);

        // The reverse request maps to the same ordered pair, so the unique constraint rejects it.
        assertThatThrownBy(() -> em.persistAndFlush(Friendship.request(ana, bob)))
                .rootCause().message().containsIgnoringCase("uk_friendships_pair");
    }

    @Test
    void userCannotBefriendThemselves() {
        User ana = user("ana");

        assertThatThrownBy(() -> Friendship.request(ana, ana)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void mapCoordinatesMustBeFractionsOfTheImage() {
        em.persistAndFlush(new MapLocation("stage", "Main stage", MapLocationCategory.VENUE, 0.5, 0.25));

        assertThatThrownBy(() -> em.persistAndFlush(new MapLocation("off", "Off map", MapLocationCategory.OTHER, 1.5, 0.2)))
                .isInstanceOf(ConstraintViolationException.class);
    }

    @Test
    void sessionSavesItsMembersAndCreatorJoinsFirst() {
        User ana = user("ana");
        User bob = user("bob");
        MapLocation stage = em.persistAndFlush(new MapLocation("stage2", "Main stage", MapLocationCategory.VENUE, 0.5, 0.5));
        Task task = new TreasureHuntTask("Dance at the main stage", 50, organization());
        task.setLocation(stage);
        task.setParticipants(2, 4);
        em.persistAndFlush(task);

        TaskSession session = new TaskSession(task, ana);
        session.addMember(bob, TaskSessionMemberStatus.INVITED);
        em.persistAndFlush(session);
        em.clear();

        TaskSession loaded = em.find(TaskSession.class, session.getId());
        assertThat(loaded.getStatus()).isEqualTo(TaskSessionStatus.OPEN);
        assertThat(loaded.getMembers()).hasSize(2);
        assertThat(loaded.getMembers().get(0).getUser().getId()).isEqualTo(ana.getId());
        assertThat(loaded.getMembers().get(0).getStatus()).isEqualTo(TaskSessionMemberStatus.JOINED);
        assertThat(loaded.getMembers().get(0).getJoinedAt()).isNotNull();
    }

    @Test
    void sameUserCannotBeInASessionTwice() {
        User ana = user("ana");
        Task task = em.persistAndFlush(new TreasureHuntTask("Find the hidden sign", 10, organization()));

        TaskSession session = new TaskSession(task, ana);
        session.addMember(ana, TaskSessionMemberStatus.INVITED);

        assertThatThrownBy(() -> em.persistAndFlush(session))
                .rootCause().message().containsIgnoringCase("uk_task_session_members_session_user");
    }
}
