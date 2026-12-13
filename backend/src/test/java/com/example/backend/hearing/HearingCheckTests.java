package com.example.backend.hearing;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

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

import com.example.backend.common.time.FestivalClock;
import com.example.backend.common.time.MutableClock;
import com.example.backend.organization.Organization;
import com.example.backend.organization.OrganizationRepository;
import com.example.backend.task.HearingCheckTask;
import com.example.backend.task.HearingCheckTaskRepository;
import com.jayway.jsonpath.JsonPath;

/**
 * Hearing checks: "before" 12:00-18:00, "after" the next morning 06:00-12:00, once per cycle (12:00 to 12:00),
 * each test saved with its score; the dev endpoints skip the windows.
 */
@SpringBootTest(properties = {
    "app.dev-seed.enabled=true",
    "spring.datasource.url=jdbc:h2:mem:hearing-test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1"
})
@AutoConfigureMockMvc
class HearingCheckTests {

    private static final int POINTS = 150;
    private static final LocalDate DAY = LocalDate.of(2026, 7, 10);
    private static final MutableClock CLOCK = new MutableClock(at(DAY, 13, 0));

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
    private OrganizationRepository organizations;

    @Autowired
    private HearingCheckTaskRepository checks;

    private static Instant at(LocalDate day, int hour, int minute) {
        return day.atTime(LocalTime.of(hour, minute)).atZone(FestivalClock.ZONE).toInstant();
    }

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

    private ResultActions submit(String token, String path, double score) throws Exception {
        return as(token, post(path).contentType(MediaType.APPLICATION_JSON)
                .content("{\"score\":%s,\"headphones\":true}".formatted(score)));
    }

    private UUID createCheck(String title) {
        Organization organization = organizations.findByName("Hearing Org")
                .orElseGet(() -> organizations.save(new Organization("Hearing Org")));
        return checks.save(new HearingCheckTask(title, POINTS, organization)).getId();
    }

    private String questStatus(UUID taskId) {
        return "$.quests[?(@.taskId == '" + taskId + "')].status";
    }

    @Test
    void beforeInTheAfternoonThenAfterNextMorningCompletesTheCycle() throws Exception {
        CLOCK.set(at(DAY, 13, 0));
        String token = register("hearing.player");
        UUID taskId = createCheck("Hearing full cycle");
        String path = "/api/tasks/hearing/" + taskId;

        as(token, get(path))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.step").value("NOT_STARTED"))
                .andExpect(jsonPath("$.available").value("BEFORE"))
                .andExpect(jsonPath("$.day").value(DAY.toString()));
        submit(token, path + "/after", -8).andExpect(jsonPath("$.error").value("before_missing"));

        submit(token, path + "/before", -9.5)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.step").value("BEFORE_DONE"))
                .andExpect(jsonPath("$.before.score").value(-9.5))
                .andExpect(jsonPath("$.waitReason").value("WAIT_FOR_AFTER"))
                .andExpect(jsonPath("$.nextOpensAt").value(at(DAY.plusDays(1), 6, 0).toString()));
        submit(token, path + "/before", -9).andExpect(jsonPath("$.error").value("before_done"));
        as(token, get("/api/users/me/progress")).andExpect(jsonPath("$.xp").value(HearingCheckService.BASELINE_XP));
        as(token, get("/api/quests")).andExpect(jsonPath(questStatus(taskId)).value("IN_PROGRESS"));

        CLOCK.set(at(DAY, 22, 0)); // the shows
        submit(token, path + "/after", -8).andExpect(status().isConflict()).andExpect(jsonPath("$.error").value("outside_window"));

        CLOCK.set(at(DAY.plusDays(1), 7, 30)); // next morning, same cycle
        submit(token, path + "/after", -6.5)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.step").value("COMPLETED"))
                .andExpect(jsonPath("$.day").value(DAY.toString()))
                .andExpect(jsonPath("$.after.score").value(-6.5))
                .andExpect(jsonPath("$.completion.xpEarned").value(POINTS))
                .andExpect(jsonPath("$.completion.totalXp").value(HearingCheckService.BASELINE_XP + POINTS))
                .andExpect(jsonPath("$.waitReason").value("DONE_TODAY"));
        submit(token, path + "/after", -6).andExpect(jsonPath("$.error").value("already_completed"));
        as(token, get("/api/quests")).andExpect(jsonPath(questStatus(taskId)).value("COMPLETED"));

        CLOCK.set(at(DAY.plusDays(1), 12, 30)); // a new cycle
        as(token, get(path))
                .andExpect(jsonPath("$.step").value("NOT_STARTED"))
                .andExpect(jsonPath("$.available").value("BEFORE"))
                .andExpect(jsonPath("$.day").value(DAY.plusDays(1).toString()));
        as(token, get("/api/quests")).andExpect(jsonPath(questStatus(taskId)).value("AVAILABLE"));
    }

    @Test
    void missingTheAfternoonTestSkipsTheMorningOne() throws Exception {
        CLOCK.set(at(DAY, 19, 0));
        String token = register("hearing.late");
        UUID taskId = createCheck("Hearing missed");
        String path = "/api/tasks/hearing/" + taskId;

        as(token, get(path))
                .andExpect(jsonPath("$.available").doesNotExist())
                .andExpect(jsonPath("$.waitReason").value("MISSED_BEFORE"))
                .andExpect(jsonPath("$.nextOpensAt").value(at(DAY.plusDays(1), 12, 0).toString()));
        submit(token, path + "/before", -9).andExpect(jsonPath("$.error").value("outside_window"));
        as(token, get("/api/quests")).andExpect(jsonPath(questStatus(taskId)).value("LOCKED"));

        CLOCK.set(at(DAY.plusDays(1), 8, 0));
        submit(token, path + "/after", -9).andExpect(jsonPath("$.error").value("before_missing"));
    }

    @Test
    void devEndpointsSkipTheWindowsAndCanStartOver() throws Exception {
        CLOCK.set(at(DAY, 23, 0));
        String token = register("hearing.dev");
        UUID taskId = createCheck("Hearing dev");
        String dev = "/api/dev/tasks/hearing/" + taskId;

        submit(token, dev + "/before", 50).andExpect(status().isBadRequest());
        submit(token, dev + "/before", -10).andExpect(jsonPath("$.step").value("BEFORE_DONE"));
        submit(token, dev + "/after", -7)
                .andExpect(jsonPath("$.step").value("COMPLETED"))
                .andExpect(jsonPath("$.timeLimits").value(false));
        as(token, delete(dev + "/me"))
                .andExpect(jsonPath("$.step").value("NOT_STARTED"))
                .andExpect(jsonPath("$.available").value("BEFORE"));
        as(token, get("/api/tasks/hearing/" + UUID.randomUUID()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("task_not_found"));
    }
}
