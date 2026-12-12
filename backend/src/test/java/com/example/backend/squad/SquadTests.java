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
                .andExpect(jsonPath("$.maxMembers").value(6)));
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
