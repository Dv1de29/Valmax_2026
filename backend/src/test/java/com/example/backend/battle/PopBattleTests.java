package com.example.backend.battle;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;

import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.support.TransactionTemplate;

import com.example.backend.common.time.FestivalClock;
import com.example.backend.common.time.MutableClock;
import com.example.backend.organization.Organization;
import com.example.backend.organization.OrganizationRepository;
import com.example.backend.task.PopBattleTask;
import com.example.backend.task.PopBattleTaskRepository;
import com.example.backend.user.UserRepository;
import com.jayway.jsonpath.JsonPath;

/** Pop battles end to end: host → scan to join → countdown → taps → the server decides and pays. */
@SpringBootTest(properties =
        "spring.datasource.url=jdbc:h2:mem:pop-battle-test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
class PopBattleTests {

    /** Today at noon, so moving minutes ahead never crosses midnight (the daily limit's day). */
    private static final MutableClock CLOCK = new MutableClock(
            LocalDate.now(FestivalClock.ZONE).atTime(12, 0).atZone(FestivalClock.ZONE).toInstant());

    @TestConfiguration
    static class ClockConfig {
        @Bean
        @Primary
        Clock testClock() {
            return CLOCK;
        }
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private PopBattleTaskRepository variants;

    @Autowired
    private OrganizationRepository organizations;

    @Autowired
    private UserRepository users;

    @Autowired
    private TransactionTemplate transactions;

    private String register(String username) throws Exception {
        String body = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%1$s@example.com","username":"%1$s","password":"secret-pass","displayName":"%1$s"}
                                """.formatted(username)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.accessToken");
    }

    private ResultActions as(String token, MockHttpServletRequestBuilder request) throws Exception {
        return mockMvc.perform(request.header(HttpHeaders.AUTHORIZATION, "Bearer " + token));
    }

    private Organization organization(String name) {
        return organizations.findByName(name).orElseGet(() -> organizations.save(new Organization(name)));
    }

    private PopBattleTask variant(String title, int targetTaps, int seconds, int points) {
        return variants.save(new PopBattleTask(title, points, organization("Battle Organizers"), targetTaps, seconds));
    }

    private ResultActions host(String token, PopBattleTask variant) throws Exception {
        return as(token, post("/api/battles/pop").contentType(MediaType.APPLICATION_JSON)
                .content("{\"taskId\":\"" + variant.getId() + "\"}"));
    }

    private String joinCode(String token, PopBattleTask variant) throws Exception {
        return JsonPath.read(host(token, variant).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(), "$.joinCode");
    }

    private ResultActions join(String token, String code) throws Exception {
        return as(token, post("/api/battles/pop/join").contentType(MediaType.APPLICATION_JSON)
                .content("{\"code\":\"" + code + "\"}"));
    }

    /** Host + join; returns the battle id, now at the start of tapping (after the countdown). */
    private String startBattle(String hostToken, String opponentToken, PopBattleTask variant) throws Exception {
        String battle = join(opponentToken, joinCode(hostToken, variant))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        CLOCK.advance(PopBattleService.COUNTDOWN);
        return JsonPath.read(battle, "$.battleId");
    }

    private ResultActions taps(String token, String battleId, int count) throws Exception {
        return as(token, post("/api/battles/pop/" + battleId + "/taps").contentType(MediaType.APPLICATION_JSON)
                .content("{\"count\":" + count + "}"));
    }

    @Test
    void firstToTheTargetWinsThePoints() throws Exception {
        String ana = register("pop.ana");
        String bob = register("pop.bob");
        PopBattleTask quick = variant("Quick test pop", 20, 10, 100);

        String hosted = host(ana, quick)
                .andExpect(jsonPath("$.link").value(Matchers.startsWith("valmax://battles/pop/join/")))
                .andExpect(jsonPath("$.battlesLeftToday").value(3))
                .andReturn().getResponse().getContentAsString();
        String started = join(bob, JsonPath.read(hosted, "$.joinCode"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RUNNING"))
                .andExpect(jsonPath("$.host.username").value("pop.ana"))
                .andExpect(jsonPath("$.opponent.username").value("pop.bob"))
                .andExpect(jsonPath("$.targetTaps").value(20))
                .andReturn().getResponse().getContentAsString();
        String battleId = JsonPath.read(started, "$.battleId");

        // During the countdown taps don't count.
        taps(ana, battleId, 5).andExpect(jsonPath("$.hostTaps").value(0));

        CLOCK.advance(PopBattleService.COUNTDOWN.plusSeconds(1));
        taps(ana, battleId, 10).andExpect(jsonPath("$.hostTaps").value(10));
        taps(bob, battleId, 6).andExpect(jsonPath("$.opponentTaps").value(6));
        // A late, lower total can't lower it.
        taps(ana, battleId, 8).andExpect(jsonPath("$.hostTaps").value(10));

        taps(ana, battleId, 20)
                .andExpect(jsonPath("$.status").value("FINISHED"))
                .andExpect(jsonPath("$.draw").value(false))
                .andExpect(jsonPath("$.hostXp").value(100))
                .andExpect(jsonPath("$.opponentXp").value(0));
        as(bob, get("/api/battles/pop/" + battleId))
                .andExpect(jsonPath("$.status").value("FINISHED"))
                .andExpect(jsonPath("$.winnerId").exists());
        as(ana, get("/api/users/me/progress")).andExpect(jsonPath("$.xp").value(100));
        as(bob, get("/api/users/me/progress")).andExpect(jsonPath("$.xp").value(0));
    }

    @Test
    void whenTimeIsUpMostTapsWinsAndADrawGivesBothTenPercent() throws Exception {
        String cara = register("pop.cara");
        String dan = register("pop.dan");
        PopBattleTask timed = variant("Timed test pop", 500, 5, 200);

        String battleId = startBattle(cara, dan, timed);
        CLOCK.advance(Duration.ofSeconds(4));
        taps(cara, battleId, 30);
        taps(dan, battleId, 20);
        CLOCK.advance(Duration.ofSeconds(3)); // past the end and the grace
        as(dan, get("/api/battles/pop/" + battleId))
                .andExpect(jsonPath("$.status").value("FINISHED"))
                .andExpect(jsonPath("$.hostXp").value(200))
                .andExpect(jsonPath("$.opponentXp").value(0));

        String drawId = startBattle(cara, dan, timed);
        CLOCK.advance(Duration.ofSeconds(4));
        taps(cara, drawId, 25);
        taps(dan, drawId, 25);
        CLOCK.advance(Duration.ofSeconds(3));
        // A report after the grace only finishes it.
        taps(dan, drawId, 40)
                .andExpect(jsonPath("$.status").value("FINISHED"))
                .andExpect(jsonPath("$.draw").value(true))
                .andExpect(jsonPath("$.opponentTaps").value(25))
                .andExpect(jsonPath("$.hostXp").value(20))
                .andExpect(jsonPath("$.opponentXp").value(20));
    }

    @Test
    void impossiblyFastTotalsAreCapped() throws Exception {
        String eve = register("pop.eve");
        String finn = register("pop.finn");
        String battleId = startBattle(eve, finn, variant("Cap test pop", 500, 30, 10));

        // Right at the start: at most 15 taps/s (plus one second of slack).
        taps(eve, battleId, 400).andExpect(jsonPath("$.hostTaps").value(15));
    }

    @Test
    void threeBattlesADayCountedWhenTheyStart() throws Exception {
        String gus = register("pop.gus");
        PopBattleTask quick = variant("Limit test pop", 5, 10, 10);
        for (int i = 1; i <= 3; i++) {
            String rival = register("pop.rival" + i);
            String battleId = startBattle(gus, rival, quick);
            CLOCK.advance(Duration.ofSeconds(1));
            taps(gus, battleId, 5).andExpect(jsonPath("$.status").value("FINISHED"));
        }
        as(gus, get("/api/battles/pop/allowance"))
                .andExpect(jsonPath("$.used").value(3))
                .andExpect(jsonPath("$.remaining").value(0));
        host(gus, quick).andExpect(status().isConflict()).andExpect(jsonPath("$.error").value("daily_limit_reached"));

        // Nor can gus join someone else's; and hosting alone (nobody joining) never used one up.
        String hana = register("pop.hana");
        join(gus, joinCode(hana, quick)).andExpect(jsonPath("$.error").value("daily_limit_reached"));
        String ivo = register("pop.ivo");
        join(ivo, joinCode(hana, quick)).andExpect(status().isOk());
        as(hana, get("/api/battles/pop/allowance")).andExpect(jsonPath("$.used").value(1));
    }

    @Test
    void joinCodesAreOneTimeExpireAndCantBeYourOwn() throws Exception {
        String jon = register("pop.jon");
        String kim = register("pop.kim");
        String lea = register("pop.lea");
        PopBattleTask quick = variant("Join test pop", 20, 10, 10);

        String code = joinCode(jon, quick);
        join(jon, code).andExpect(status().isConflict()).andExpect(jsonPath("$.error").value("cannot_join_own_battle"));

        // Hosting again replaces the code; cancelling ends it.
        String fresh = joinCode(jon, quick);
        join(kim, code).andExpect(status().isNotFound()).andExpect(jsonPath("$.error").value("battle_not_found"));
        String hosted = host(jon, quick).andReturn().getResponse().getContentAsString();
        as(jon, delete("/api/battles/pop/" + JsonPath.read(hosted, "$.battleId"))).andExpect(status().isNoContent());
        join(kim, fresh).andExpect(jsonPath("$.error").value("battle_not_found"));

        String expiring = joinCode(jon, quick);
        CLOCK.advance(PopBattleService.JOIN_CODE_LIFETIME.plusSeconds(1));
        join(kim, expiring).andExpect(status().isConflict()).andExpect(jsonPath("$.error").value("join_expired"));

        // Used once: a third player can't join a running battle, nor can its players start another.
        String used = joinCode(jon, quick);
        join(kim, used).andExpect(status().isOk());
        join(lea, used).andExpect(jsonPath("$.error").value("battle_not_found"));
        host(kim, quick).andExpect(jsonPath("$.error").value("already_in_battle"));
    }

    @Test
    void organizationMembersManageTheirVariants() throws Exception {
        String staff = register("pop.staff");
        String player = register("pop.player");
        String rival = register("pop.rivalstaff");
        transactions.executeWithoutResult(status -> {
            users.findByUsername("pop.staff").orElseThrow().setOrganization(organization("Battle Organizers"));
            users.findByUsername("pop.rivalstaff").orElseThrow().setOrganization(organization("Rival Organizers"));
        });
        String body = """
                {"title":"Staff pop","description":"Made by staff","targetTaps":80,"durationSeconds":15,"points":120}
                """;

        String created = as(staff, post("/api/tasks/pop-battles").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.organizationName").value("Battle Organizers"))
                .andExpect(jsonPath("$.active").value(true))
                .andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(created, "$.taskId");
        as(player, post("/api/tasks/pop-battles").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.error").value("not_in_organization"));
        as(staff, post("/api/tasks/pop-battles").contentType(MediaType.APPLICATION_JSON)
                        .content(body.replace("\"targetTaps\":80", "\"targetTaps\":2")))
                .andExpect(status().isBadRequest());
        as(player, get("/api/tasks/pop-battles"))
                .andExpect(jsonPath("$[?(@.title == 'Staff pop')].targetTaps").value(80));

        String off = body.replace("\"points\":120}", "\"points\":120,\"active\":false}");
        as(rival, put("/api/tasks/pop-battles/" + id).contentType(MediaType.APPLICATION_JSON).content(off))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.error").value("not_task_staff"));
        as(staff, put("/api/tasks/pop-battles/" + id).contentType(MediaType.APPLICATION_JSON).content(off))
                .andExpect(status().isOk()).andExpect(jsonPath("$.active").value(false));
        as(player, get("/api/tasks/pop-battles"))
                .andExpect(jsonPath("$[?(@.title == 'Staff pop')]").isEmpty());
    }
}
