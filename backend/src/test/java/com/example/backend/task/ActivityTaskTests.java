package com.example.backend.task;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.UUID;

import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.support.TransactionTemplate;

import com.example.backend.organization.Organization;
import com.example.backend.organization.OrganizationRepository;
import com.example.backend.user.UserRepository;
import com.jayway.jsonpath.JsonPath;

/** Activities end to end: the player starts one and shows a QR, staff of its organization confirm it. */
@SpringBootTest(properties =
        "spring.datasource.url=jdbc:h2:mem:activity-test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
class ActivityTaskTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ActivityTaskRepository activities;

    @Autowired
    private OrganizationRepository organizations;

    @Autowired
    private UserRepository users;

    @Autowired
    private TaskSessionRepository sessions;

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

    private ActivityTask activity(String title, int points, String organizationName) {
        return activities.save(new ActivityTask(title, points, organization(organizationName)));
    }

    /** Registers a staff member of that organization (role and organization come from the database). */
    private String staff(String username, String organizationName) throws Exception {
        String token = register(username);
        transactions.executeWithoutResult(status -> users.findByUsername(username).orElseThrow()
                .setOrganization(organization(organizationName)));
        return token;
    }

    private String start(String player, ActivityTask task) throws Exception {
        String body = as(player, post("/api/tasks/activities/" + task.getId() + "/start"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.claimCode");
    }

    private ResultActions confirm(String staff, String code) throws Exception {
        return as(staff, post("/api/tasks/activities/claims/" + code + "/confirm"));
    }

    @Test
    void staffScanConfirmsAndThePlayerGetsTheXp() throws Exception {
        String player = register("act.player");
        String host = staff("act.host", "Organizers A1");
        ActivityTask dance = activity("Dance battle", 200, "Organizers A1");

        as(player, get("/api/tasks/activities"))
                .andExpect(jsonPath("$[?(@.title == 'Dance battle')].organizationName").value("Organizers A1"));

        String started = as(player, post("/api/tasks/activities/" + dance.getId() + "/start"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Dance battle"))
                .andExpect(jsonPath("$.link").value(Matchers.startsWith("valmax://tasks/activity/claim/")))
                .andExpect(jsonPath("$.expiresAt").exists())
                .andReturn().getResponse().getContentAsString();
        String code = JsonPath.read(started, "$.claimCode");
        String sessionId = JsonPath.read(started, "$.sessionId");
        as(player, get("/api/tasks/activities/sessions/" + sessionId))
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.result").value(Matchers.nullValue()));

        as(host, get("/api/tasks/activities/claims/" + code))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.player.username").value("act.player"))
                .andExpect(jsonPath("$.title").value("Dance battle"))
                .andExpect(jsonPath("$.points").value(200));

        confirm(host, code)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.player.username").value("act.player"))
                .andExpect(jsonPath("$.result.sessionId").value(sessionId))
                .andExpect(jsonPath("$.result.xpEarned").value(200))
                .andExpect(jsonPath("$.result.totalXp").value(200));

        // The player's waiting screen sees it (if it missed the socket event).
        as(player, get("/api/tasks/activities/sessions/" + sessionId))
                .andExpect(jsonPath("$.status").value("COMPLETED"))
                .andExpect(jsonPath("$.result.xpEarned").value(200));
        as(player, get("/api/users/me/progress")).andExpect(jsonPath("$.xp").value(200));

        // The code is spent, and the activity counts once.
        confirm(host, code).andExpect(status().isNotFound()).andExpect(jsonPath("$.error").value("claim_not_found"));
        as(player, post("/api/tasks/activities/" + dance.getId() + "/start"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("already_completed"));
    }

    @Test
    void squadMultiplierBoostsTheXp() throws Exception {
        String player = register("act.lead");
        String mate = register("act.mate");
        String host = staff("act.host2", "Organizers A2");
        String created = as(player, post("/api/squads").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Activity Crew\"}"))
                .andReturn().getResponse().getContentAsString();
        as(mate, post("/api/squads/join").contentType(MediaType.APPLICATION_JSON)
                .content("{\"code\":\"" + JsonPath.read(created, "$.joinCode") + "\"}")).andExpect(status().isOk());
        ActivityTask workshop = activity("Workshop", 100, "Organizers A2");

        confirm(host, start(player, workshop))
                .andExpect(jsonPath("$.result.multiplier").value(1.3))
                .andExpect(jsonPath("$.result.xpEarned").value(130));
    }

    @Test
    void onlyTheTasksOwnStaffCanConfirmAndNotForThemselves() throws Exception {
        String player = register("act.guest");
        String otherPlayer = register("act.other");
        String otherOrgStaff = staff("act.rival", "Rival Org");
        String host = staff("act.host3", "Organizers A3");
        ActivityTask task = activity("Silent disco", 50, "Organizers A3");
        String code = start(player, task);

        confirm(otherPlayer, code).andExpect(status().isForbidden()).andExpect(jsonPath("$.error").value("not_task_staff"));
        confirm(otherOrgStaff, code).andExpect(jsonPath("$.error").value("not_task_staff"));
        as(otherPlayer, get("/api/tasks/activities/claims/" + code)).andExpect(jsonPath("$.error").value("not_task_staff"));

        // Staff doing the activity themselves can't confirm their own QR.
        String ownCode = start(host, task);
        confirm(host, ownCode).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("cannot_confirm_own_task"));

        // Someone else's session is hidden.
        String started = as(player, post("/api/tasks/activities/" + task.getId() + "/start"))
                .andReturn().getResponse().getContentAsString();
        as(otherPlayer, get("/api/tasks/activities/sessions/" + JsonPath.read(started, "$.sessionId")))
                .andExpect(status().isNotFound());
    }

    @Test
    void codesExpireAndStartingAgainReplacesThem() throws Exception {
        String player = register("act.late");
        String host = staff("act.host4", "Organizers A4");
        ActivityTask task = activity("Late activity", 10, "Organizers A4");

        String first = start(player, task);
        String second = start(player, task);
        confirm(host, first).andExpect(jsonPath("$.error").value("claim_not_found"));

        // Fifteen minutes later.
        transactions.executeWithoutResult(status -> sessions.findByClaimCode(second).orElseThrow()
                .issueClaim(second, Instant.now().minusSeconds(1)));
        confirm(host, second).andExpect(status().isConflict()).andExpect(jsonPath("$.error").value("claim_expired"));

        // A fresh code works and reuses the same attempt.
        confirm(host, start(player, task)).andExpect(status().isOk());
        as(player, post("/api/tasks/activities/" + UUID.randomUUID() + "/start"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("task_not_found"));
    }
}
