package com.example.backend.squad;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.jayway.jsonpath.JsonPath;

/** Squads end to end through the HTTP API. */
@SpringBootTest(properties =
        "spring.datasource.url=jdbc:h2:mem:squad-test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
class SquadTests {

    @Autowired
    private MockMvc mockMvc;

    private record Account(String token, String id) {
    }

    private Account register(String username) throws Exception {
        String body = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%1$s@example.com","username":"%1$s","password":"secret-pass","displayName":"%1$s"}
                                """.formatted(username)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return new Account(JsonPath.read(body, "$.accessToken"), JsonPath.read(body, "$.user.id"));
    }

    private ResultActions as(Account account, MockHttpServletRequestBuilder request) throws Exception {
        return mockMvc.perform(request.header(HttpHeaders.AUTHORIZATION, "Bearer " + account.token()));
    }

    private ResultActions create(Account leader, String name) throws Exception {
        return as(leader, post("/api/squads").contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"" + name + "\"}"));
    }

    private ResultActions join(Account member, String code) throws Exception {
        return as(member, post("/api/squads/join").contentType(MediaType.APPLICATION_JSON)
                .content("{\"code\":\"" + code + "\"}"));
    }

    private String joinCode(ResultActions result) throws Exception {
        return JsonPath.read(result.andReturn().getResponse().getContentAsString(), "$.joinCode");
    }

    @Test
    void createJoinAndView() throws Exception {
        Account leader = register("sq.lead");
        Account friend = register("sq.friend");

        String code = joinCode(create(leader, "Main Stage Crew")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Main Stage Crew"))
                .andExpect(jsonPath("$.leader.id").value(leader.id()))
                .andExpect(jsonPath("$.members.length()").value(1))
                .andExpect(jsonPath("$.members[0].leader").value(true))
                .andExpect(jsonPath("$.maxMembers").value(6))
                .andExpect(jsonPath("$.multiplierTiers.length()").value(5))
                .andExpect(jsonPath("$.multiplierTiers[0].minMembers").value(2))
                .andExpect(jsonPath("$.multiplierTiers[0].multiplier").value(1.3))
                .andExpect(jsonPath("$.multiplierTiers[4].minMembers").value(6))
                .andExpect(jsonPath("$.multiplierTiers[4].multiplier").value(1.7)));
        assertThat(code).matches("[A-HJ-NP-Z2-9]{6}");

        // Case and the "VALMAX-" prefix don't matter.
        join(friend, " valmax-" + code.toLowerCase() + " ")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.members.length()").value(2))
                .andExpect(jsonPath("$.members[1].user.username").value("sq.friend"))
                .andExpect(jsonPath("$.members[1].leader").value(false));

        as(friend, get("/api/squads/me")).andExpect(jsonPath("$.joinCode").value(code));
        as(register("sq.loner"), get("/api/squads/me"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("not_in_squad"));
    }

    @Test
    void atMostOneSquadPerUser() throws Exception {
        Account ana = register("sq.ana");
        Account bob = register("sq.bob");
        String bobsCode = joinCode(create(bob, "Bob's"));

        create(ana, "First").andExpect(status().isCreated());
        create(ana, "Second").andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("already_in_squad"));
        join(ana, bobsCode).andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("already_in_squad"));
    }

    @Test
    void squadsHoldAtMostSixMembers() throws Exception {
        Account leader = register("sq.big0");
        String code = joinCode(create(leader, "Six Pack"));
        for (int i = 1; i < 6; i++) {
            join(register("sq.big" + i), code).andExpect(status().isOk());
        }

        join(register("sq.big6"), code)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("squad_full"));
        as(leader, get("/api/squads/me")).andExpect(jsonPath("$.members.length()").value(6));
    }

    @Test
    void simultaneousJoinsNeverExceedTheLimit() throws Exception {
        Account leader = register("sq.race0");
        String code = joinCode(create(leader, "Race"));
        for (int i = 1; i < 5; i++) {
            join(register("sq.race" + i), code);
        }
        List<Account> contenders = new java.util.ArrayList<>();
        for (int i = 0; i < 5; i++) {
            contenders.add(register("sq.rush" + i));
        }

        var start = new java.util.concurrent.CountDownLatch(1);
        var pool = java.util.concurrent.Executors.newFixedThreadPool(contenders.size());
        List<java.util.concurrent.Future<Integer>> statuses = new java.util.ArrayList<>();
        for (Account contender : contenders) {
            statuses.add(pool.submit(() -> {
                start.await();
                return join(contender, code).andReturn().getResponse().getStatus();
            }));
        }
        start.countDown();
        List<Integer> results = new java.util.ArrayList<>();
        for (var status : statuses) {
            results.add(status.get());
        }
        pool.shutdown();

        assertThat(results).filteredOn(status -> status == 200).hasSize(1);
        assertThat(results).filteredOn(status -> status != 200).containsOnly(409);
        as(leader, get("/api/squads/me")).andExpect(jsonPath("$.members.length()").value(6));
    }

    @Test
    void leaderRemovesMembersAndOthersCannot() throws Exception {
        Account leader = register("sq.boss");
        Account m1 = register("sq.m1");
        Account m2 = register("sq.m2");
        String code = joinCode(create(leader, "Crew"));
        join(m1, code);
        join(m2, code);

        as(m1, delete("/api/squads/me/members/" + m2.id()))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("not_leader"));
        as(leader, delete("/api/squads/me/members/" + leader.id()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("cannot_remove_self"));
        as(leader, delete("/api/squads/me/members/" + m2.id()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.members.length()").value(2));

        // Removed members are free to join again (or anywhere else).
        as(m2, get("/api/squads/me")).andExpect(status().isNotFound());
        join(m2, code).andExpect(status().isOk());
    }

    @Test
    void leaderLeavingHandsOverToTheLongestMember() throws Exception {
        Account leader = register("sq.first");
        Account second = register("sq.second");
        Account third = register("sq.third");
        String code = joinCode(create(leader, "Relay"));
        join(second, code);
        join(third, code);

        as(leader, post("/api/squads/me/leave")).andExpect(status().isNoContent());

        String body = as(third, get("/api/squads/me"))
                .andExpect(jsonPath("$.leader.id").value(second.id()))
                .andReturn().getResponse().getContentAsString();
        List<String> members = JsonPath.read(body, "$.members[*].user.username");
        assertThat(members).containsExactly("sq.second", "sq.third");
        as(leader, get("/api/squads/me")).andExpect(status().isNotFound());
    }

    @Test
    void lastMemberLeavingDeletesTheSquad() throws Exception {
        Account solo = register("sq.solo");
        String code = joinCode(create(solo, "Just Me"));

        as(solo, post("/api/squads/me/leave")).andExpect(status().isNoContent());

        join(register("sq.late"), code)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("squad_not_found"));
    }

    @Test
    void onlyTheLeaderDeletesAndEveryoneIsFreedAfterwards() throws Exception {
        Account leader = register("sq.owner");
        Account member = register("sq.member");
        String code = joinCode(create(leader, "Temporary"));
        join(member, code);

        as(member, delete("/api/squads/me")).andExpect(status().isForbidden());
        as(leader, delete("/api/squads/me")).andExpect(status().isNoContent());

        as(member, get("/api/squads/me")).andExpect(status().isNotFound());
        create(member, "New Start").andExpect(status().isCreated());
        create(leader, "Again").andExpect(status().isCreated());
    }

    /** Makes two users friends (b asks back after a asked → accepted). */
    private void befriend(Account a, Account b) throws Exception {
        for (Account[] pair : new Account[][] {{a, b}, {b, a}}) {
            as(pair[0], post("/api/friends/requests").contentType(MediaType.APPLICATION_JSON)
                    .content("{\"userId\":\"" + pair[1].id() + "\"}"));
        }
    }

    private ResultActions invite(Account by, Account friend) throws Exception {
        return as(by, post("/api/squads/me/invites").contentType(MediaType.APPLICATION_JSON)
                .content("{\"userId\":\"" + friend.id() + "\"}"));
    }

    private String inviteId(ResultActions result) throws Exception {
        return JsonPath.read(result.andReturn().getResponse().getContentAsString(), "$.id");
    }

    @Test
    void invitableSaysWhoCanBeInvitedAndWhyNot() throws Exception {
        Account me = register("inv.me");
        Account inSquad = register("inv.inside");
        Account free = register("inv.free");
        Account busy = register("inv.busy");
        Account invited = register("inv.invited");
        Account stranger = register("inv.stranger");
        for (Account friend : List.of(inSquad, free, busy, invited)) {
            befriend(me, friend);
        }
        String code = joinCode(create(me, "Inviters"));
        join(inSquad, code);
        create(busy, "Elsewhere");
        invite(me, invited).andExpect(status().isCreated());

        String body = as(me, get("/api/squads/me/invitable"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(3))
                .andReturn().getResponse().getContentAsString();
        List<String> usernames = JsonPath.read(body, "$.items[*].user.username");
        assertThat(usernames).containsExactlyInAnyOrder("inv.free", "inv.busy", "inv.invited")
                .doesNotContain("inv.inside", "inv.stranger", "inv.me");
        assertThat(JsonPath.<List<Object>>read(body, "$.items[?(@.user.username == 'inv.free')].canInvite"))
                .containsExactly(true);
        assertThat(JsonPath.<List<Object>>read(body, "$.items[?(@.user.username == 'inv.busy')].reason"))
                .containsExactly("IN_SQUAD");
        assertThat(JsonPath.<List<Object>>read(body, "$.items[?(@.user.username == 'inv.invited')].reason"))
                .containsExactly("ALREADY_INVITED");
        assertThat(body).doesNotContain("@example.com");

        as(me, get("/api/squads/me/invitable").queryParam("query", "@FRE"))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].canInvite").value(true))
                .andExpect(jsonPath("$.items[0].reason").doesNotExist());
        as(stranger, get("/api/squads/me/invitable")).andExpect(status().isNotFound());
    }

    @Test
    void inviteeAcceptsToJoinAndOtherInvitesDisappear() throws Exception {
        Account leaderA = register("ia.leader");
        Account leaderB = register("ib.leader");
        Account friend = register("i.friend");
        befriend(leaderA, friend);
        befriend(leaderB, friend);
        create(leaderA, "Squad A");
        create(leaderB, "Squad B");

        String fromA = inviteId(invite(leaderA, friend)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.squadName").value("Squad A"))
                .andExpect(jsonPath("$.invitee.username").value("i.friend")));
        invite(leaderB, friend).andExpect(status().isCreated());
        invite(leaderA, friend).andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("already_invited"));

        // Not a member until accepting.
        as(friend, get("/api/squads/me")).andExpect(status().isNotFound());
        as(friend, get("/api/squads/invites"))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[1].squadName").value("Squad A"))
                .andExpect(jsonPath("$[1].memberCount").value(1))
                .andExpect(jsonPath("$[1].invitedBy.username").value("ia.leader"))
                .andExpect(jsonPath("$[0].joinCode").doesNotExist());

        // Only the invitee can answer.
        as(leaderB, post("/api/squads/invites/" + fromA + "/accept")).andExpect(status().isNotFound());

        as(friend, post("/api/squads/invites/" + fromA + "/accept"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Squad A"))
                .andExpect(jsonPath("$.members.length()").value(2));
        as(friend, get("/api/squads/invites")).andExpect(jsonPath("$").isEmpty());
        as(leaderB, get("/api/squads/me/invitable"))
                .andExpect(jsonPath("$.items[0].reason").value("IN_SQUAD"));
    }

    @Test
    void declineDeletesTheInviteAndTheyCanBeInvitedAgain() throws Exception {
        Account leader = register("d.leader");
        Account friend = register("d.friend");
        befriend(leader, friend);
        create(leader, "Decliners");

        String id = inviteId(invite(leader, friend));
        as(friend, post("/api/squads/invites/" + id + "/decline")).andExpect(status().isNoContent());
        as(friend, post("/api/squads/invites/" + id + "/accept"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("invite_not_found"));
        invite(leader, friend).andExpect(status().isCreated());
    }

    @Test
    void inviteRules() throws Exception {
        Account leader = register("r.leader");
        Account member = register("r.member");
        Account stranger = register("r.stranger");
        Account busy = register("r.busy");
        befriend(leader, member);
        befriend(leader, busy);
        String code = joinCode(create(leader, "Rules"));
        create(busy, "Busy Squad");

        invite(leader, stranger).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("not_friends"));
        invite(leader, busy).andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("user_in_squad"));
        invite(leader, leader).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("cannot_invite_self"));
        invite(stranger, leader).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("not_in_squad"));

        // Any member may invite; a full squad can't, and an invite to a squad that filled up can't be accepted.
        join(member, code);
        Account late = register("r.late");
        befriend(member, late);
        String lateInvite = inviteId(invite(member, late).andExpect(status().isCreated()));
        for (int i = 0; i < 4; i++) {
            join(register("r.fill" + i), code);
        }
        Account another = register("r.another");
        befriend(member, another);
        invite(member, another).andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("squad_full"));
        as(late, post("/api/squads/invites/" + lateInvite + "/accept"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("squad_full"));
        as(late, get("/api/squads/invites")).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void deletingASquadDeletesItsInvites() throws Exception {
        Account leader = register("x.leader");
        Account friend = register("x.friend");
        befriend(leader, friend);
        create(leader, "Short Lived");
        invite(leader, friend);

        as(leader, delete("/api/squads/me")).andExpect(status().isNoContent());
        as(friend, get("/api/squads/invites")).andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void validationAndUnknownCodes() throws Exception {
        Account user = register("sq.val");

        create(user, "   ").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("validation_failed"))
                .andExpect(jsonPath("$.fields.name").exists());
        create(user, "x".repeat(41)).andExpect(status().isBadRequest());
        join(user, "ZZZZZZ").andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("squad_not_found"));
        as(user, post("/api/squads/me/leave")).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("not_in_squad"));
        mockMvc.perform(get("/api/squads/me")).andExpect(status().isUnauthorized());
    }
}
